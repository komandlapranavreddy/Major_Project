"""Compare a Model 3 export with the original EdgeLegal classifier on shared pairs."""
import argparse
from collections import Counter
import json
import math
from pathlib import Path

from sklearn.metrics import f1_score

from backend.app.held_out_metrics import LABELS, paired_interval

ROOT = Path(__file__).resolve().parents[2]


def index(path, id_fields):
    rows = json.loads(path.read_bytes())["rows"]
    indexed = {tuple(row[key] for key in id_fields): row for row in rows}
    if len(indexed) != len(rows):
        raise ValueError(f"Duplicate cases in {path}")
    return indexed


def metrics(gold, verdicts):
    hits = Counter(g for g, verdict in zip(gold, verdicts, strict=True) if g == verdict)
    correct = hits.total()
    return {
        "correct": correct,
        "cases": len(gold),
        "accuracy": correct / len(gold),
        "macro_f1": f1_score(gold, verdicts, labels=LABELS, average="macro", zero_division=0),
        "recall": {label: {"correct": hits[label], "total": gold.count(label)} for label in LABELS},
        "false_mentions": gold.count("NotMentioned") - hits["NotMentioned"],
    }


def compare(candidate_path, reference_path, reference_fields, split, expected_contracts):
    candidate = index(candidate_path, ("document_id", "hypothesis_id"))
    baseline = index(reference_path, reference_fields)
    dataset = json.loads((ROOT / "backend/data/contractnli" / f"{split}.json").read_bytes())
    expected = {(doc["id"], h): a["choice"] for doc in dataset["documents"]
                for h, a in doc["annotation_sets"][0]["annotations"].items()}
    if candidate.keys() != expected.keys() or len(baseline) != expected_contracts * 17:
        raise ValueError(f"{split}: unexpected cohort")
    counts = Counter(doc for doc, _ in baseline)
    if len(counts) != expected_contracts or set(counts.values()) != {17}:
        raise ValueError(f"{split}: expected complete reference contracts")
    if tuple(json.loads(candidate_path.read_bytes())["label_order"]) != LABELS:
        raise ValueError("Unexpected probability label order")
    for key, row in candidate.items():
        probabilities = row["probs"]
        if (expected[key] != row["gold_label"] or len(probabilities) != len(LABELS)
                or any(not 0 <= p <= 1 for p in probabilities)
                or not math.isclose(sum(probabilities), 1, abs_tol=1e-5)
                or LABELS[max(range(len(LABELS)), key=probabilities.__getitem__)] != row["pred_label"]):
            raise ValueError(f"Invalid candidate prediction for {key}")
    by_contract = {doc: [0, counts[doc]] for doc in sorted(counts)}
    gold, before, after = [], [], []
    fixed = harmed = 0
    for key, reference in baseline.items():
        row = candidate[key]
        label, old, new = reference["gold"], reference["predicted"], row["pred_label"]
        if label != row["gold_label"] or old not in LABELS:
            raise ValueError(f"Invalid reference prediction for {key}")
        gold.append(label)
        before.append(old)
        after.append(new)
        fixed += old != label == new
        harmed += new != label == old
        by_contract[key[0]][0] += int(new == label) - int(old == label)
    return {
        "baseline": metrics(gold, before), "model3": metrics(gold, after),
        "fixed": fixed, "harmed": harmed, "accuracy_delta_pp": 100 * (fixed - harmed) / len(gold),
        "paired_contract_bootstrap_95ci_pp": paired_interval(by_contract),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="Folder with Model 3's manifest and exports")
    args = parser.parse_args()
    output = args.output
    dev = compare(output / "dev_predictions.json", ROOT / "results/document-nli/dev_predictions.json",
                  ("document_id", "hypothesis_id"), "dev", 61)
    held_out = compare(output / "test_predictions.json", ROOT / "results/held-out/document_only.json",
                       ("doc_id", "hyp_id"), "test", 103)
    text = json.dumps({"development": dev, "matched_test": held_out}, indent=2)
    (output / "paired_comparison.json").write_text(text + "\n", encoding="utf-8")
    print(text)


if __name__ == "__main__":
    main()

