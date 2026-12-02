"""Train the stride-192 DocumentV2 ensemble member and export its locked predictions."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import shutil
import sys
import tempfile
from urllib.request import Request, urlopen
from zipfile import ZipFile

import train_document_v2 as trainer


SEED = 2026
STRIDE = 192
EPOCHS = 3
CHECKPOINT = "document_v2_seed2026_stride192.pt"
ARCHIVE_SHA = "6db674939af60a1bcfc81206030540daab9af9d5d6e98d073e93007213d57e46"
TEST_SPLIT = (123, 2091, "d1b4c170db11ce33d4da990050bfe79cbb07d6a66bc899679ac5082dbc4de5a0")
RELEASE = ("https://github.com/Manideep220305/EdgeLegal/releases/download/"
           "research-artifacts-2026-11-15/contractnli-splits.zip")


def file_hash(path):
    with path.open("rb") as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()


def read_json(path):
    return json.loads(path.read_bytes())


def archive_for(path):
    if not path.is_file():
        print("Downloading pinned ContractNLI data.", flush=True)
        with urlopen(Request(RELEASE, headers={"User-Agent": "EdgeLegal-training"}), timeout=120) as response:
            raw = response.read()
        if trainer.digest(raw) != ARCHIVE_SHA:
            raise ValueError("Downloaded ContractNLI archive hash mismatch")
        pending = path.with_suffix(".partial")
        pending.write_bytes(raw)
        pending.replace(path)
    if file_hash(path) != ARCHIVE_SHA:
        raise ValueError(f"Wrong dataset archive at {path}")


def extract_split(archive, split, inputs):
    with ZipFile(archive) as package:
        names = [name for name in package.namelist() if Path(name).name == f"{split}.json"]
        if len(names) != 1:
            raise ValueError(f"Expected one {split}.json in ContractNLI archive")
        raw = package.read(names[0])
    if trainer.digest(raw) != trainer.SPLITS[split][2]:
        raise ValueError(f"Hash mismatch for {split}.json")
    (inputs / f"{split}.json").write_bytes(raw)


def train(inputs, baseline, output, extra=()):
    old_args = sys.argv
    sys.argv = [str(Path(trainer.__file__)), "--data-dir", str(inputs),
                "--baseline-predictions", str(baseline), "--output-dir", str(output),
                "--backbone", trainer.BACKBONE, "--backbone-revision", trainer.REVISION,
                "--epochs", str(EPOCHS), "--use-null-sink", "--use-evidence-stats",
                "--lr", "1e-5", "--head-lr", "5e-5", "--grad-accum", "8", "--window-batch", "1",
                "--contradiction-weight", "1.0", *extra]
    try:
        trainer.main()
    finally:
        sys.argv = old_args


def epochs_from(run):
    history = []
    for epoch in range(1, EPOCHS + 1):
        folder = run / f"epoch-{epoch:02d}"
        required = ("comparison.json", "dev_predictions.json")
        if not all((folder / name).is_file() for name in required):
            break
        item = read_json(folder / "comparison.json")
        if item["epoch"] != epoch or item["candidate"]["cases"] != 1037:
            raise ValueError(f"Unexpected dev summary in {folder}")
        history.append(item)
    return history


def select_epoch(history):
    if len(history) != EPOCHS:
        raise ValueError("Expected a completed dev evaluation for all three epochs")
    return max(history, key=trainer.selection_score)


def mounted_checkpoint(kernel):
    root = Path("/kaggle/input")
    slug = kernel.rsplit("/", 1)[-1]
    candidates = [path.parent for path in root.rglob("segment.json")
                  if slug in path.parts and (path.parent / "resume.pt").is_file()]
    if len(candidates) != 1:
        raise FileNotFoundError(f"Expected one resume checkpoint from {kernel}; found {len(candidates)}.")
    return candidates[0]


def export_rows(source, cases):
    output = []
    for row, case in zip(source, cases, strict=True):
        if (row["document_id"], row["hypothesis_id"], row["gold"]) != (*case.key, case.gold):
            raise ValueError(f"Prediction does not match dataset case {case.key}")
        p = row["probabilities"]
        if (len(p) != len(trainer.LABELS) or any(not 0 <= x <= 1 for x in p)
                or not math.isclose(sum(p), 1.0, abs_tol=1e-5)):
            raise ValueError(f"Invalid probabilities for {case.key}")
        prediction = trainer.LABELS[max(range(len(p)), key=p.__getitem__)]
        if prediction != row["predicted"]:
            raise ValueError(f"Prediction and probability order disagree for {case.key}")
        output.append({"document_id": case.document_id, "hypothesis_id": case.hypothesis_id,
                       "gold_label": case.gold, "pred_label": prediction, "probs": p,
                       "window_count": row["window_count"], "evidence_window": row["evidence_window"],
                       "null_attention": row["null_attention"]})
    return {"label_order": list(trainer.LABELS), "rows": output}


def score(export):
    return trainer.metrics([row["gold_label"] for row in export["rows"]],
                           [row["pred_label"] for row in export["rows"]])


def predict_test(checkpoint, cases, precision):
    from transformers import AutoConfig, AutoModelForSequenceClassification, AutoTokenizer

    torch = trainer.torch
    dtype = {"torch.bfloat16": torch.bfloat16, "torch.float16": torch.float16}[precision]
    if dtype == torch.bfloat16 and not torch.cuda.is_bf16_supported(including_emulation=False):
        raise RuntimeError("The locked checkpoint was trained with BF16. Use a BF16-capable GPU for evaluation.")
    config = AutoConfig.from_pretrained(trainer.BACKBONE, revision=trainer.REVISION)
    backbone = AutoModelForSequenceClassification.from_config(config, dtype=torch.float32)
    model = trainer.DocumentNLIV2(backbone, use_null_sink=True, use_evidence_stats=True, window_batch=1)
    del backbone
    state = torch.load(checkpoint, map_location="cpu", weights_only=True, mmap=True)
    model.load_state_dict(state, strict=True)
    del state
    model.cuda().eval().requires_grad_(False)
    tokenizer = AutoTokenizer.from_pretrained(trainer.BACKBONE, revision=trainer.REVISION, use_fast=True)
    if not tokenizer.is_fast:
        raise ValueError("Expected a fast tokenizer")
    limits = trainer.document_limits(tokenizer, cases)
    with torch.inference_mode():
        rows, _ = trainer.run_epoch(
            model, tokenizer, cases, limits, dtype,
            argparse.Namespace(contradiction_weight=1.0, use_null_sink=True, smoke=False),
        )
    return export_rows(rows, cases)


def render(dev, test, epoch):
    lines = ["# DocumentV2 Model 3", "",
             f"Seed {SEED}, stride {STRIDE}, best dev epoch {epoch}.",
             "Test is a previously inspected benchmark. Epoch selection used dev accuracy, then dev Macro F1.", "",
             "| Split | Accuracy | Macro F1 | Contradiction recall | Entailment recall | Not Mentioned recall |",
             "|---|---:|---:|---:|---:|---:|"]
    for name, result in (("Dev", dev), ("Test", test)):
        recall = " | ".join(f"{r['correct']}/{r['total']} ({r['rate']:.2%})"
                            for r in result["recall"].values())
        lines.append(f"| {name} | {result['correct']}/{result['cases']} ({result['accuracy']:.2%}) | "
                     f"{result['macro_f1']:.4f} | {recall} |")
    return "\n".join(lines) + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--baseline", type=Path, required=True)
    parser.add_argument("--archive", type=Path)
    parser.add_argument("--smoke", action="store_true")
    parser.add_argument("--segment-steps", type=int)
    parser.add_argument("--previous")
    args = parser.parse_args()
    if args.segment_steps is not None and args.segment_steps < 1:
        parser.error("--segment-steps must be positive")
    torch = trainer.torch
    if not torch.cuda.is_available():
        raise RuntimeError("Select a CUDA GPU accelerator in Kaggle or Colab.")
    torch.backends.cuda.matmul.allow_tf32 = False
    trainer.SEED = SEED
    trainer.OVERLAP = STRIDE
    trainer.SPLITS = {**trainer.SPLITS, "test": TEST_SPLIT}
    out = args.out
    out.mkdir(parents=True, exist_ok=True)
    finished = out / "manifest.json"
    if finished.is_file():
        manifest = read_json(finished)
        for name, expected in manifest["output_sha256"].items():
            if file_hash(out / name) != expected:
                raise ValueError(f"Saved output hash mismatch: {name}")
        print((out / "summary.md").read_text(encoding="utf-8"), flush=True)
        return
    archive = args.archive or out / "contractnli-splits.zip"
    archive_for(archive)
    inputs = out / "inputs"
    inputs.mkdir(exist_ok=True)
    extract_split(archive, "train", inputs)
    extract_split(archive, "dev", inputs)
    if args.smoke:
        train(inputs, args.baseline, out / "smoke-training", ("--smoke",))
        return
    link = out / "training_run.json"
    run = out / read_json(link)["run"] / "training" if link.is_file() else None
    history = epochs_from(run) if run is not None else []
    saved_segment = run is not None and (run / "segment.json").is_file() and (run / "resume.pt").is_file()
    if len(history) < EPOCHS and not saved_segment:
        attempt = Path(tempfile.mkdtemp(prefix="run-", dir=out))
        run = attempt / "training"
        trainer.write_json(link, {"run": attempt.name})
        if len(list(out.glob("run-*"))) > 1:
            print("Starting a new training attempt. Previous epoch files are still in their run folders.", flush=True)
        extra = []
        if args.segment_steps:
            extra.extend(("--segment-steps", str(args.segment_steps)))
        if args.previous:
            extra.extend(("--resume-from", str(mounted_checkpoint(args.previous))))
        train(inputs, args.baseline, run, extra)
        history = epochs_from(run)
    if len(history) < EPOCHS:
        if not (run / "segment.json").is_file():
            raise ValueError("Training stopped without a resume checkpoint")
        progress = read_json(run / "segment.json")
        trainer.write_json(out / "progress.json", {**progress, "completed_epochs": history})
        print(json.dumps(progress, indent=2), flush=True)
        return
    winner = select_epoch(history)
    epoch = winner["epoch"]
    source = run / f"epoch-{epoch:02d}"
    checkpoint = out / CHECKPOINT
    expected = winner["checkpoint_sha256"]
    if not checkpoint.is_file() or file_hash(checkpoint) != expected:
        pending = checkpoint.with_suffix(".partial")
        shutil.copyfile(source / "document_v2.pt", pending)
        if file_hash(pending) != expected:
            raise ValueError("Best dev checkpoint hash mismatch")
        pending.replace(checkpoint)
    dev = export_rows(read_json(source / "dev_predictions.json")["rows"], trainer.read_cases(inputs, "dev"))
    dev_metrics = score(dev)
    if dev_metrics != winner["candidate"]:
        raise ValueError("Best epoch summary does not match its saved dev predictions")
    trainer.write_json(out / "dev_predictions.json", dev)
    lock_path = out / "locked_dev.json"
    lock = {"epoch": epoch, "checkpoint_sha256": expected, "dev_prediction_sha256": file_hash(out / "dev_predictions.json")}
    if lock_path.is_file() and read_json(lock_path) != lock:
        raise ValueError("Existing dev lock differs from the selected checkpoint")
    trainer.write_json(lock_path, lock)
    print(f"Locked epoch {epoch} on dev. Evaluating test with seed {SEED}, stride {STRIDE}.", flush=True)
    extract_split(archive, "test", inputs)
    cases = trainer.read_cases(inputs, "test")
    training_manifest = read_json(run / "manifest.json")
    test = predict_test(checkpoint, cases, training_manifest["runtime"]["precision"])
    test_metrics = score(test)
    trainer.write_json(out / "test_predictions.json", test)
    summary = render(dev_metrics, test_metrics, epoch)
    (out / "summary.md").write_text(summary, encoding="utf-8")
    manifest = {
        "model": "DocumentV2 Model 3", "seed": SEED, "stride": STRIDE, "max_length": trainer.MAX_LENGTH,
        "label_order": list(trainer.LABELS), "backbone": trainer.BACKBONE, "backbone_revision": trainer.REVISION,
        "training": training_manifest, "epochs": history,
        "selection": {"criteria": ["dev_accuracy", "dev_macro_f1", "earliest_epoch"], **lock},
        "dataset_archive_sha256": ARCHIVE_SHA,
        "split_sha256": {split: values[2] for split, values in trainer.SPLITS.items()},
        "previously_inspected_benchmark": True, "test_accessed": True,
        "dev": dev_metrics, "test": test_metrics,
        "runner_sha256": file_hash(Path(__file__)),
        "output_sha256": {name: file_hash(out / name)
                          for name in (CHECKPOINT, "dev_predictions.json", "test_predictions.json", "summary.md")},
    }
    trainer.write_json(finished, manifest)
    print(summary, flush=True)
    print(f"Best checkpoint: {checkpoint}", flush=True)


if __name__ == "__main__":
    main()
