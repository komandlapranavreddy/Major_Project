"""Standalone Model 3 inference for one contract and hypothesis."""

import argparse
from contextlib import nullcontext
import hashlib
import json
from pathlib import Path

import torch
from transformers import AutoConfig, AutoModelForSequenceClassification, AutoTokenizer

if __package__:
    from . import train_document_v2 as trainer
else:
    import train_document_v2 as trainer


CHECKPOINT = Path(__file__).with_name("document_v2_seed2026_stride192.pt")
EXPECTED_SHA256 = "6297b88ac52e3ca855af102d0fed0c25c697e356e68799f1d99e973a45baebd0"


class Model3Reviewer:
    """Load once per process and reuse for full-contract verdicts."""

    def __init__(self, checkpoint=CHECKPOINT, device=None, precision=None):
        self.device = torch.device(device or ("cuda" if torch.cuda.is_available() else "cpu"))
        self.precision = precision or ("fp16" if self.device.type == "cuda" else "fp32")
        if self.precision not in {"fp16", "fp32"}:
            raise ValueError("Precision must be fp16 or fp32")
        if self.precision == "fp16" and self.device.type != "cuda":
            raise ValueError("FP16 requires CUDA. Use FP32 on CPU.")
        checkpoint = Path(checkpoint)
        with checkpoint.open("rb") as stream:
            if hashlib.file_digest(stream, "sha256").hexdigest() != EXPECTED_SHA256:
                raise ValueError("Checkpoint checksum does not match the locked Model 3 weights")

        model_name, revision = trainer.BACKBONE, trainer.REVISION
        config = AutoConfig.from_pretrained(model_name, revision=revision)
        backbone = AutoModelForSequenceClassification.from_config(config, dtype=torch.float32)
        self.model = trainer.DocumentNLIV2(
            backbone, use_null_sink=True, use_evidence_stats=True, window_batch=1,
        )
        del backbone
        state = torch.load(checkpoint, map_location="cpu", weights_only=True, mmap=True)
        self.model.load_state_dict(state, strict=True)
        del state
        self.model.to(self.device).eval().requires_grad_(False)
        self.tokenizer = AutoTokenizer.from_pretrained(model_name, revision=revision, use_fast=True)
        if not self.tokenizer.is_fast:
            raise ValueError("Model 3 requires fast tokenization for character offsets")
        trainer.MAX_LENGTH = 512
        trainer.OVERLAP = 192

    @torch.inference_mode()
    def predict(self, contract_text, hypothesis):
        if not contract_text.strip() or not hypothesis.strip():
            raise ValueError("A nonempty contract and hypothesis are required")
        case = trainer.Case(0, "inference", hypothesis, contract_text, "", ())
        limits = trainer.document_limits(self.tokenizer, [case])
        windows, offsets = trainer.encode_document(self.tokenizer, case, limits[case.document_id])
        context = torch.autocast("cuda", dtype=torch.float16) if self.precision == "fp16" else nullcontext()
        with context:
            logits, evidence, attention = self.model(windows, self.tokenizer)
        if not torch.isfinite(logits).all() or not torch.isfinite(evidence).all():
            raise ValueError("Model 3 returned nonfinite inference scores")
        probs = logits.softmax(dim=-1)
        label_id = probs.argmax().item()
        start, end = offsets[evidence.argmax().item()]
        return {
            "label": trainer.LABELS[label_id],
            "confidence": probs[label_id].item(),
            "label_order": list(trainer.LABELS),
            "probabilities": probs.tolist(),
            "window_count": len(windows),
            "evidence_window": [start, end],
            "evidence_text": contract_text[start:end],
            "null_attention": attention[-1].item(),
        }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--checkpoint", type=Path, default=CHECKPOINT)
    parser.add_argument("--contract", type=Path, required=True, help="UTF-8 contract text")
    parser.add_argument("--hypothesis", required=True)
    parser.add_argument("--device")
    parser.add_argument("--precision", choices=("fp16", "fp32"))
    args = parser.parse_args()
    reviewer = Model3Reviewer(args.checkpoint, args.device, args.precision)
    result = reviewer.predict(args.contract.read_text(encoding="utf-8-sig"), args.hypothesis)
    print(json.dumps(result, indent=2))
