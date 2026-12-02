"""Train a whole-document DeBERTa model using ContractNLI train and dev."""
from __future__ import annotations

import argparse
from collections import Counter
from dataclasses import dataclass
import hashlib
from importlib.metadata import version
import json
import math
import os
from pathlib import Path
import random
import re
import shutil
import time

import torch
from sklearn.metrics import f1_score
from torch import nn
from torch.nn import functional as F
from transformers import AutoModelForSequenceClassification, AutoTokenizer, get_linear_schedule_with_warmup

BACKBONE = "MoritzLaurer/DeBERTa-v3-large-mnli-fever-anli-ling-wanli"
REVISION = "b3546ea6b0346eb6f8d5d68b13c7dc6d0376b3d7"
SEED = 42
LABELS = ("Contradiction", "Entailment", "NotMentioned")
LABEL_IDS = {label: i for i, label in enumerate(LABELS)}
SPLITS = {
    "train": (423, 7191, "3bbd02df4cc256c2322e862039c52e35ddb776af4dc0e013c3c5f27da6458d2e"),
    "dev": (61, 1037, "ec35aa76c04debfba8e4bc813a3eacde1727a03871cff71c8f60b4dbb37cf15d"),
}
BASELINE_HASH = "45ab7f4e5571758e438d0fe2dd94211372a84d25b5ca52de847d2a8f05b47749"
BASELINE_CHECKPOINT_HASH = "1fa9dc54a46cb58a1475a604e9975201eb50680abcbb8f63ca13d155ad4c5b0c"
MAX_LENGTH, OVERLAP = 512, 96
EVIDENCE_WEIGHT, SMOOTHING, CLIP, DECAY, WARMUP = 0.5, 0.05, 1.0, 0.01, 0.10


def digest(data):
    return hashlib.sha256(data).hexdigest()


def write_json(path, value):
    pending = path.with_suffix(".tmp")
    pending.write_text(json.dumps(value, indent=2, allow_nan=False) + "\n", encoding="utf-8")
    os.replace(pending, path)


@dataclass(frozen=True)
class Case:
    document_id: int
    hypothesis_id: str
    hypothesis: str
    text: str
    gold: str
    spans: tuple

    @property
    def key(self):
        return self.document_id, self.hypothesis_id


def read_cases(directory, split):
    contracts, count, expected = SPLITS[split]
    raw = (directory / f"{split}.json").read_bytes()
    if digest(raw) != expected:
        raise ValueError(f"Hash mismatch for {split}.json")
    data = json.loads(raw)
    cases = []
    for doc in data["documents"]:
        annotations = doc["annotation_sets"][0]["annotations"]
        if len(annotations) != 17 or set(annotations) != set(data["labels"]):
            raise ValueError(f"Unexpected hypotheses for document {doc['id']}")
        for hid, annotation in annotations.items():
            spans = tuple(doc["spans"][i] for i in annotation["spans"]) if split == "train" else ()
            cases.append(Case(doc["id"], hid, data["labels"][hid]["hypothesis"], doc["text"],
                              annotation["choice"], spans))
    if (len({case.document_id for case in cases}), len({case.key for case in cases}), len(cases)) != (
        contracts, count, count
    ):
        raise ValueError(f"Unexpected {split} cohort")
    return cases


def load_baseline(path, dev):
    raw = path.read_bytes()
    if digest(raw) != BASELINE_HASH:
        raise ValueError("Saved fixed-window baseline hash mismatch")
    rows = json.loads(raw)["rows"]
    saved = {(r["document_id"], r["hypothesis_id"]): (r["gold"], r["predicted"]) for r in rows}
    if len(rows) != len(dev) or set(saved) != {c.key for c in dev}:
        raise ValueError("Saved baseline development cases do not match")
    if any(saved[c.key][0] != c.gold or saved[c.key][1] not in LABEL_IDS for c in dev):
        raise ValueError("Invalid matched baseline verdict or label")
    baseline = [saved[c.key][1] for c in dev]
    scores = metrics([c.gold for c in dev], baseline)
    if scores["correct"] != 893 or scores["recall"]["Contradiction"]["correct"] != 71 or round(scores["macro_f1"], 4) != 0.8113:
        raise ValueError("Saved baseline metrics did not reproduce")
    return baseline, scores


def encode_document(tokenizer, case, limits):
    # Same pair order, overflow policy and offsets as train_document.py.
    encoded = tokenizer(case.hypothesis, case.text, truncation="only_second", max_length=MAX_LENGTH,
                        stride=OVERLAP, return_overflowing_tokens=True, return_offsets_mapping=True)
    windows, bounds = [], []
    for i, offsets in enumerate(encoded["offset_mapping"]):
        real = [offset for offset, part in zip(offsets, encoded.sequence_ids(i), strict=True)
                if part == 1 and offset[0] < offset[1]]
        if not real:
            raise ValueError(f"No document tokens for {case.key}")
        bounds.append((real[0][0], real[-1][1]))
        windows.append({key: encoded[key][i] for key in tokenizer.model_input_names if key in encoded})
    if (bounds[0][0], bounds[-1][1]) != limits or any(
        a > previous_end or b <= previous_end
        for (_, previous_end), (a, b) in zip(bounds, bounds[1:])
    ):
        raise ValueError(f"Tokenizer overflow failed to cover {case.key}")
    return windows, bounds


def evidence_targets(text, spans, bounds):
    # Ignore windows that contain only part of a gold span, as in the original trainer.
    trimmed = []
    for start, end in spans:
        excerpt = text[start:end]
        if excerpt.strip():
            trimmed.append((start + len(excerpt) - len(excerpt.lstrip()), start + len(excerpt.rstrip())))
    return [1 if any(a <= start and end <= b for start, end in trimmed)
            else -1 if any(start < b and end > a for start, end in trimmed) else 0 for a, b in bounds]


class DocumentNLIV2(nn.Module):
    def __init__(self, pretrained, use_null_sink, use_evidence_stats, window_batch):
        super().__init__()
        self.encoder = pretrained.deberta
        self.pooler = pretrained.pooler
        self.dropout = pretrained.dropout
        hidden = pretrained.classifier.in_features
        if hidden != pretrained.config.hidden_size:
            raise ValueError("Pooler output and encoder hidden dimensions differ")
        self.evidence_head = nn.Linear(hidden, 1)
        self.classifier = nn.Linear(hidden + (4 if use_evidence_stats else 0), len(LABELS))
        self.use_evidence_stats = use_evidence_stats
        self.window_batch = window_batch
        if use_null_sink:
            self.h_null = nn.Parameter(torch.empty(1, hidden))
            nn.init.normal_(self.h_null, std=0.001)
            self.s_null = nn.Parameter(torch.zeros(1, 1))
        else:
            self.register_parameter("h_null", None)
            self.register_parameter("s_null", None)

    def combine(self, representations):
        scores = self.evidence_head(representations).float()
        all_scores, all_repr = scores, representations.float()
        if self.h_null is not None:
            all_scores = torch.cat((scores, self.s_null.float()), dim=0)
            all_repr = torch.cat((all_repr, self.h_null.float()), dim=0)
        attention = all_scores.softmax(dim=0)
        document = (attention * all_repr).sum(dim=0)
        if self.use_evidence_stats:
            real = scores.squeeze(-1).sigmoid()
            top = real.topk(min(2, real.numel())).values
            gap = top[0] - top[1] if top.numel() == 2 else top[0]
            stats = torch.stack((top[0], real.mean(), real.sum(), gap))
            document = torch.cat((document, stats), dim=0)
        logits = self.classifier(self.dropout(document))
        return logits.float(), scores.squeeze(-1), attention.squeeze(-1)

    def forward(self, windows, tokenizer):
        encoded = []
        device = self.classifier.weight.device
        for start in range(0, len(windows), self.window_batch):
            batch = tokenizer.pad(windows[start:start + self.window_batch], return_tensors="pt").to(device)
            hidden = self.encoder(**batch).last_hidden_state
            encoded.append(self.pooler(hidden))
        return self.combine(torch.cat(encoded))


def metrics(gold, predicted):
    support = Counter(gold)
    hits = Counter(g for g, p in zip(gold, predicted, strict=True) if g == p)
    correct = sum(hits.values())
    return {"correct": correct, "cases": len(gold), "accuracy": correct / len(gold),
            "macro_f1": f1_score(gold, predicted, labels=LABELS, average="macro", zero_division=0),
            "recall": {label: {"correct": hits[label], "total": support[label],
                               "rate": hits[label] / support[label]} for label in LABELS}}


def memory():
    gib = 1024**3
    return {"peak_allocated_gib": torch.cuda.max_memory_allocated() / gib,
            "peak_reserved_gib": torch.cuda.max_memory_reserved() / gib,
            "total_gib": torch.cuda.get_device_properties(0).total_memory / gib}


def document_limits(tokenizer, cases):
    limits = {}
    for case in cases:
        if case.document_id not in limits:
            all_offsets = tokenizer(case.text, add_special_tokens=False,
                                    return_offsets_mapping=True, verbose=False)["offset_mapping"]
            real_offsets = [(a, b) for a, b in all_offsets if a < b]
            limits[case.document_id] = (real_offsets[0][0], real_offsets[-1][1])
    return limits


def run_epoch(model, tokenizer, cases, limits, dtype, args, optimizer=None, scheduler=None, scaler=None):
    training = optimizer is not None
    model.train(training)
    weights = torch.tensor([args.contradiction_weight, 1.0, 1.0], device="cuda")
    rows, losses = [], []
    updates = skipped = max_windows = 0
    started = time.perf_counter()
    if training:
        optimizer.zero_grad(set_to_none=True)
    for i, case in enumerate(cases):
        windows, bounds = encode_document(tokenizer, case, limits[case.document_id])
        max_windows = max(max_windows, len(windows))
        with torch.set_grad_enabled(training), torch.autocast("cuda", dtype=dtype):
            logits, evidence, attention = model(windows, tokenizer)
            if logits.shape != (3,) or evidence.shape != (len(windows),) or attention.shape != (
                len(windows) + int(args.use_null_sink),
            ):
                raise ValueError(f"Unexpected forward shapes for {case.key}")
            if args.smoke and not torch.isclose(attention.sum(), attention.new_tensor(1.0), atol=1e-6):
                raise ValueError("Attention does not sum to one")
            if training:
                gold = torch.tensor([LABEL_IDS[case.gold]], device="cuda")
                # Reduction='none' keeps the optional class weighting meaningful
                # when a forward pass contains just one contract-hypothesis pair.
                loss = F.cross_entropy(logits[None], gold, label_smoothing=SMOOTHING,
                                       reduction="none")[0] * weights[gold[0]]
                targets = torch.tensor(evidence_targets(case.text, case.spans, bounds), device="cuda")
                valid = targets >= 0
                if valid.any():
                    loss = loss + EVIDENCE_WEIGHT * F.binary_cross_entropy_with_logits(
                        evidence[valid], targets[valid].float()
                    )
        if training:
            value = float(loss.detach())
            if not math.isfinite(value):
                raise FloatingPointError(f"Nonfinite loss for {case.key}")
            losses.append(value)
            group_start = i - i % args.grad_accum
            group_size = min(args.grad_accum, len(cases) - group_start)
            scaler.scale(loss / group_size).backward()
            if i + 1 == group_start + group_size:
                scaler.unscale_(optimizer)
                norm = nn.utils.clip_grad_norm_(model.parameters(), CLIP, error_if_nonfinite=not scaler.is_enabled())
                before = scaler.get_scale()
                scaler.step(optimizer)
                scaler.update()
                if scaler.get_scale() < before:
                    skipped += 1
                else:
                    if not torch.isfinite(norm):
                        raise FloatingPointError("Nonfinite gradient after unscale")
                    updates += 1
                    scheduler.step()
                optimizer.zero_grad(set_to_none=True)
        else:
            if not torch.isfinite(logits).all():
                raise FloatingPointError(f"Nonfinite dev logits for {case.key}")
            rows.append({"document_id": case.document_id, "hypothesis_id": case.hypothesis_id,
                         "gold": case.gold, "predicted": LABELS[logits.argmax().item()],
                         "probabilities": logits.softmax(-1).tolist(),
                         "window_count": len(windows), "evidence_window": bounds[evidence.argmax().item()],
                         "null_attention": attention[-1].item() if args.use_null_sink else None})
        if (i + 1) % 100 == 0 or i + 1 == len(cases):
            print(f"{'Train' if training else 'Dev'} {i+1}/{len(cases)} in {time.perf_counter()-started:.0f}s", flush=True)
    return rows, {"cases": len(cases), "mean_loss": sum(losses) / len(losses) if losses else None,
                  "optimizer_updates": updates, "overflow_skipped_updates": skipped,
                  "max_windows": max_windows, "elapsed_seconds": time.perf_counter() - started, **memory()}


def merge_training(previous, current):
    if not previous:
        return current
    cases = previous["cases"] + current["cases"]
    return {
        "cases": cases,
        "mean_loss": sum(item["mean_loss"] * item["cases"] for item in (previous, current)) / cases,
        **{key: previous[key] + current[key] for key in
           ("optimizer_updates", "overflow_skipped_updates", "elapsed_seconds")},
        **{key: max(previous[key], current[key]) for key in
           ("max_windows", "peak_allocated_gib", "peak_reserved_gib", "total_gib")},
    }


def selection_score(item):
    return item["candidate"]["correct"], item["candidate"]["macro_f1"], -item["epoch"]


def checkpoint_state(output, model, optimizer, scheduler, scaler, epoch, consumed, training):
    pending = output / "resume.partial"
    torch.save({"model": model.state_dict(), "optimizer": optimizer.state_dict(),
                "scheduler": scheduler.state_dict(), "scaler": scaler.state_dict(),
                "cpu_rng": torch.get_rng_state(), "cuda_rng": torch.cuda.get_rng_state(),
                "epoch": epoch, "consumed": consumed, "training": training}, pending)
    pending.replace(output / "resume.pt")
    write_json(output / "segment.json", {"next_epoch": epoch, "cases_consumed": consumed,
                                          "training": training})


def carry_results(previous, output):
    history = json.loads((previous / "comparison.json").read_bytes())["epochs"]
    for item in history:
        name = f"epoch-{item['epoch']:02d}"
        target = output / name
        target.mkdir()
        for file in ("comparison.json", "dev_predictions.json"):
            shutil.copyfile(previous / name / file, target / file)
    if history:
        winner = f"epoch-{max(history, key=selection_score)['epoch']:02d}"
        shutil.copyfile(previous / winner / "document_v2.pt", output / winner / "document_v2.pt")
    return history


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--backbone", default=BACKBONE)
    parser.add_argument("--backbone-revision")
    parser.add_argument("--use-null-sink", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--use-evidence-stats", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--lr", type=float, default=1e-5, help="Encoder and pretrained pooler learning rate")
    parser.add_argument("--head-lr", type=float, default=5e-5)
    parser.add_argument("--epochs", type=int, default=3)
    parser.add_argument("--grad-accum", type=int, default=8)
    parser.add_argument("--window-batch", type=int, default=1)
    parser.add_argument("--contradiction-weight", type=float, default=1.0)
    parser.add_argument("--data-dir", type=Path, required=True)
    parser.add_argument("--baseline-predictions", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--smoke", action="store_true")
    parser.add_argument("--resume-from", type=Path)
    parser.add_argument("--segment-steps", type=int)
    args = parser.parse_args()
    revision = args.backbone_revision or (REVISION if args.backbone == BACKBONE else "")
    if not re.fullmatch(r"[0-9a-f]{40}", revision):
        parser.error("Supply a full --backbone-revision commit SHA for an alternative backbone")
    if min(args.epochs, args.grad_accum, args.window_batch) < 1 or any(
        not math.isfinite(v) or v <= 0 for v in (args.lr, args.head_lr, args.contradiction_weight)
    ):
        parser.error("Training settings must be finite and positive")
    if not torch.cuda.is_available():
        raise RuntimeError("A CUDA GPU is required")
    random.seed(SEED)
    torch.manual_seed(SEED)
    torch.cuda.manual_seed_all(SEED)
    torch.backends.cuda.matmul.allow_tf32 = False
    dtype = torch.bfloat16 if torch.cuda.is_bf16_supported(including_emulation=False) else torch.float16
    train, dev = read_cases(args.data_dir, "train"), read_cases(args.data_dir, "dev")
    if {c.document_id for c in train} & {c.document_id for c in dev} or {
        " ".join(c.text.split()) for c in train
    } & {" ".join(c.text.split()) for c in dev}:
        raise ValueError("Training and development contracts overlap")
    saved_dev, baseline = load_baseline(args.baseline_predictions, dev)
    steps_per_epoch = math.ceil(len(train) / args.grad_accum)
    steps = steps_per_epoch * args.epochs
    warmup_steps = math.ceil(steps * WARMUP)
    output = args.output_dir
    output.mkdir(parents=True, exist_ok=False)
    manifest = {
        "seed": SEED, "backbone": args.backbone, "backbone_revision": revision,
        "train_sha256": SPLITS["train"][2], "dev_sha256": SPLITS["dev"][2],
        "baseline_predictions_sha256": BASELINE_HASH, "baseline_checkpoint_sha256": BASELINE_CHECKPOINT_HASH,
        "source_sha256": digest(Path(__file__).read_bytes()), "test_accessed": False,
        "runtime": {"gpu": torch.cuda.get_device_name(0), "cuda": torch.version.cuda,
                    "precision": str(dtype), "versions": {n: version(n) for n in
                    ("torch", "transformers", "tokenizers", "scikit-learn", "sentencepiece")}},
        "settings": {"epochs": args.epochs, "encoder_lr": args.lr, "head_lr": args.head_lr,
                     "grad_accum": args.grad_accum, "window_batch": args.window_batch,
                     "gradient_checkpointing": True, "gradient_checkpointing_use_reentrant": False,
                     "grad_scaler": {"enabled": dtype == torch.float16, "initial_scale": 1024},
                     "gradient_clip": CLIP, "weight_decay": DECAY, "optimizer": "fused AdamW",
                     "adam_betas": [0.9, 0.999], "adam_eps": 1e-8, "max_pair_tokens": MAX_LENGTH,
                     "hypothesis_first": True, "stride": OVERLAP, "evidence_weight": EVIDENCE_WEIGHT,
                     "label_smoothing": SMOOTHING, "contradiction_weight": args.contradiction_weight,
                     "scheduler": "linear", "warmup_fraction": WARMUP, "warmup_steps": warmup_steps,
                     "planned_optimizer_steps": steps, "use_null_sink": args.use_null_sink,
                     "use_evidence_stats": args.use_evidence_stats, "null_vector_init_std": 0.001,
                     "null_score_init": 0.0, "smoke": args.smoke},
        "train_cases": len(train), "dev_cases_evaluated_per_epoch": 32 if args.smoke else len(dev),
        "train_contracts": len({c.document_id for c in train}), "dev_contracts": len({c.document_id for c in dev}),
    }
    write_json(output / "manifest.json", manifest)
    tokenizer = AutoTokenizer.from_pretrained(args.backbone, revision=revision, use_fast=True)
    pretrained = AutoModelForSequenceClassification.from_pretrained(
        args.backbone, revision=revision, use_safetensors=True, dtype=torch.float32
    )
    if not tokenizer.is_fast or pretrained.config.model_type != "deberta-v2":
        raise ValueError("Expected a fast tokenizer and a DeBERTa-v2/v3 backbone")
    if args.backbone == BACKBONE and pretrained.config.hidden_size != 1024:
        raise ValueError("Expected 1024-dimensional DeBERTa-large hidden states")
    pretrained.gradient_checkpointing_enable(gradient_checkpointing_kwargs={"use_reentrant": False})
    model = DocumentNLIV2(pretrained, args.use_null_sink, args.use_evidence_stats, args.window_batch).cuda()
    if not model.encoder.is_gradient_checkpointing:
        raise RuntimeError("Encoder gradient checkpointing was not enabled")
    del pretrained
    encoder_params = list(model.encoder.parameters()) + list(model.pooler.parameters())
    encoder_ids = {id(parameter) for parameter in encoder_params}
    head_params = [parameter for parameter in model.parameters() if id(parameter) not in encoder_ids]
    optimizer = torch.optim.AdamW([{"params": encoder_params, "lr": args.lr},
                                   {"params": head_params, "lr": args.head_lr}], weight_decay=DECAY, fused=True)
    scheduler = get_linear_schedule_with_warmup(optimizer, warmup_steps, steps)
    scaler = torch.amp.GradScaler("cuda", enabled=dtype == torch.float16, init_scale=1024)
    limits = document_limits(tokenizer, train + (dev[:32] if args.smoke else dev))
    history = []
    first_epoch = 1
    consumed = 0
    previous_training = None
    if args.resume_from:
        old_manifest = json.loads((args.resume_from / "manifest.json").read_bytes())
        for key in ("seed", "backbone", "backbone_revision", "train_sha256", "dev_sha256",
                    "baseline_predictions_sha256", "source_sha256", "settings"):
            if manifest[key] != old_manifest[key]:
                raise ValueError(f"Resume settings differ for {key}")
        for key in ("versions", "precision"):
            if manifest["runtime"][key] != old_manifest["runtime"][key]:
                raise ValueError(f"Resume runtime differs for {key}")
        state = torch.load(args.resume_from / "resume.pt", map_location="cpu", weights_only=True, mmap=True)
        model.load_state_dict(state["model"], strict=True)
        optimizer.load_state_dict(state["optimizer"])
        scheduler.load_state_dict(state["scheduler"])
        scaler.load_state_dict(state["scaler"])
        torch.set_rng_state(state["cpu_rng"])
        torch.cuda.set_rng_state(state["cuda_rng"])
        first_epoch, consumed, previous_training = state["epoch"], state["consumed"], state["training"]
        del state
        history = carry_results(args.resume_from, output)
        if (len(history) + 1 != first_epoch or not 0 <= consumed < len(train)
                or consumed % args.grad_accum or not 1 <= first_epoch <= args.epochs):
            raise ValueError("Resume position does not match completed epochs")
        print(f"Resuming epoch {first_epoch} at training case {consumed}/{len(train)}.", flush=True)
    write_json(output / "comparison.json", {"baseline": baseline, "epochs": history})
    if args.smoke:
        # Time the normal training order and its longest contract separately.
        longest = max(train, key=lambda case: len(case.text))
        order = train.copy()
        random.Random(SEED + 1).shuffle(order)
        representative = order[:96]
        _, timing = run_epoch(model, tokenizer, representative, limits, dtype, args,
                              optimizer, scheduler, scaler)
        _, stress = run_epoch(model, tokenizer, [longest], limits, dtype, args,
                              optimizer, scheduler, scaler)
        _, inference = run_epoch(model, tokenizer, dev[:32], limits, dtype, args)
        if not timing["optimizer_updates"]:
            raise RuntimeError("No successful optimizer updates in smoke test")
        result = {"passed": True, "timed_training_cases": len(representative), "training": timing,
                  "longest_contract": longest.document_id, "stress": stress,
                  "timed_dev_cases": 32, "development": inference}
        write_json(output / "smoke.json", result)
        print(json.dumps(result, indent=2), flush=True)
        return
    for epoch in range(first_epoch, args.epochs + 1):
        torch.cuda.reset_peak_memory_stats()
        order = train.copy()
        random.Random(SEED + epoch).shuffle(order)
        print(f"Epoch {epoch}/{args.epochs} on {torch.cuda.get_device_name(0)} ({dtype})", flush=True)
        end = len(order)
        if args.segment_steps:
            end = min(end, consumed + args.segment_steps * args.grad_accum)
        print(f"Training cases {consumed + 1}–{end} of {len(order)}.", flush=True)
        _, current = run_epoch(model, tokenizer, order[consumed:end], limits, dtype, args,
                               optimizer, scheduler, scaler)
        training = merge_training(previous_training, current)
        if end < len(order):
            checkpoint_state(output, model, optimizer, scheduler, scaler, epoch, end, training)
            print(f"Saved recoverable checkpoint at {end}/{len(order)}.", flush=True)
            return
        if not training["optimizer_updates"]:
            raise RuntimeError("No successful optimizer updates")
        torch.cuda.reset_peak_memory_stats()
        rows, development = run_epoch(model, tokenizer, dev, limits, dtype, args)
        gold = [row["gold"] for row in rows]
        predicted = [row["predicted"] for row in rows]
        candidate = metrics(gold, predicted)
        fixed = sum(b != g == p for g, b, p in zip(gold, saved_dev, predicted, strict=True))
        harmed = sum(b == g != p for g, b, p in zip(gold, saved_dev, predicted, strict=True))
        if fixed - harmed != candidate["correct"] - baseline["correct"]:
            raise ValueError("Invalid paired counts")
        for row, before in zip(rows, saved_dev, strict=True):
            row["baseline_predicted"] = before
        checks = {
            "accuracy_improved": candidate["correct"] > baseline["correct"],
            "macro_f1_improved": candidate["macro_f1"] > baseline["macro_f1"],
            "contradiction_recall_not_lower": candidate["recall"]["Contradiction"]["correct"] >= 71,
        }
        comparison = {"epoch": epoch, "baseline": baseline, "candidate": candidate, "fixed": fixed,
                      "harmed": harmed, "net_correct": fixed - harmed, "dev_checks": checks,
                      "eligible_for_manual_review": all(checks.values()),
                      "training": training, "development": development}
        staging = output / f".epoch-{epoch:02d}-writing"
        staging.mkdir()
        if not history or selection_score(comparison) > selection_score(max(history, key=selection_score)):
            torch.save({name: tensor.detach().cpu() for name, tensor in model.state_dict().items()},
                       staging / "document_v2.pt")
            with (staging / "document_v2.pt").open("rb") as stream:
                comparison["checkpoint_sha256"] = hashlib.file_digest(stream, "sha256").hexdigest()
        write_json(staging / "dev_predictions.json", {"rows": rows})
        write_json(staging / "comparison.json", comparison)
        staging.rename(output / f"epoch-{epoch:02d}")
        history.append(comparison)
        write_json(output / "comparison.json", {"baseline": baseline, "epochs": history})
        print(json.dumps(comparison, indent=2), flush=True)
        if args.segment_steps and epoch < args.epochs:
            checkpoint_state(output, model, optimizer, scheduler, scaler, epoch + 1, 0, None)
            return
        consumed, previous_training = 0, None


if __name__ == "__main__":
    main()
