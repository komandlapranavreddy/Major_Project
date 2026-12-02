"""Audit a fixed second-lookup trigger on saved ContractNLI development windows.

Run from the repository root with python -m backend.app.evaluate_lookup_trigger.
Only the hypothesis and the saved top passage are available to lookup_reasons.
"""
import hashlib
import json
import random
import re
from collections import Counter, defaultdict
from pathlib import Path

from .parsing.clause_references import INTERNAL, OF_PHRASE, REFERENCE

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "backend/data/contractnli/dev.json"
PREDICTIONS = ROOT / "results/document-nli/dev_predictions.json"
OUTPUT = PREDICTIONS.with_name("lookup_trigger_audit.json")

# Require a syntactic pointer to avoid treating a numbered heading as a reference.
POINTER = re.compile(
    r"\b(?:under|except(?: as (?:provided|set (?:out|forth)) in)?|pursuant to|"
    r"subject to|in accordance with|as (?:provided|specified|defined|described) in|"
    r"set (?:out|forth) in|refer to|see|comply with|provisions? of)\s+(?:the\s+)?$",
    re.IGNORECASE,
)
SHARING_TERMS = ("Representative", "Permitted Recipient", "Permitted Disclosee")
USE_TERMS = ("Residual",)


def lookup_reasons(hypothesis, passage):
    reasons = []
    for match in REFERENCE.finditer(passage):
        suffix = passage[match.end():]
        if OF_PHRASE.match(suffix) and not INTERNAL.match(suffix):
            continue
        if POINTER.search(passage[:match.start()]):
            reasons.append("numbered_reference")
            break

    terms = ()
    if "may share" in hypothesis.lower():
        terms = SHARING_TERMS
    elif "for any purpose other than" in hypothesis.lower():
        terms = USE_TERMS
    for term in terms:
        name = rf"\b{re.escape(term)}s?\b"
        if not re.search(name, passage, re.I):
            continue
        # Explicit definitions either follow the name or introduce it in parentheses.
        defined = re.search(
            name + r'''["'”’]?\s+(?:(?:shall|will)\s+)?(?:means?|includes?|refers? to|is defined as|are defined as)\b'''
            + r'''|\(\s*(?:(?:collectively|together|each|the|its|hereinafter|referred to as)[,\s]+)*["'“‘]?'''
            + name + r'''["'”’]?\s*\)''',
            passage, re.I,
        )
        if not defined:
            reasons.append("no_visible_definition:" + term)
    return reasons


def diagnostics(rows):
    """Counts for disjoint coverage states and overlapping decision outcomes."""
    return Counter({
        "cases": len(rows),
        "incomplete_evidence": sum(r["coverage"] in ("zero", "some") for r in rows),
        "zero_complete_spans": sum(r["coverage"] == "zero" for r in rows),
        "some_complete_spans": sum(r["coverage"] == "some" for r in rows),
        "all_spans": sum(r["coverage"] == "all" for r in rows),
        "no_annotated_evidence": sum(r["coverage"] == "unannotated" for r in rows),
        "correct_verdict": sum(r["correct"] for r in rows),
        "wrong_verdict": sum(not r["correct"] for r in rows),
        "wrong_and_incomplete": sum(not r["correct"] and r["coverage"] in ("zero", "some") for r in rows),
    })


def evaluate():
    data = json.loads(DATA.read_bytes())
    predictions = json.loads(PREDICTIONS.read_bytes())["rows"]
    documents = {d["id"]: d for d in data["documents"]}
    expected = {(d["id"], h) for d in documents.values() for h in d["annotation_sets"][0]["annotations"]}
    keys = [(r["document_id"], r["hypothesis_id"]) for r in predictions]
    if len(documents) != 61 or len(keys) != 1037 or len(set(keys)) != len(keys) or set(keys) != expected:
        raise ValueError("Development cohort mismatch")

    # Freeze every decision before joining any annotation or evaluating any verdict.
    decisions = []
    for r in predictions:
        d = documents[r["document_id"]]
        start, end = r["evidence_window"]
        if not 0 <= start < end <= len(d["text"]):
            raise ValueError("Invalid passage bounds")
        hypothesis = data["labels"][r["hypothesis_id"]]["hypothesis"]
        decisions.append(lookup_reasons(hypothesis, d["text"][start:end]))

    rows = []
    for r, reasons in zip(predictions, decisions):
        doc_id, hyp_id = r["document_id"], r["hypothesis_id"]
        d = documents[doc_id]
        annotation = d["annotation_sets"][0]["annotations"][hyp_id]
        if annotation["choice"] != r["gold"]:
            raise ValueError("Gold label mismatch")
        indices = annotation["spans"]
        if bool(indices) != (r["gold"] != "NotMentioned") or len(indices) != len(set(indices)):
            raise ValueError("Unexpected span annotation")
        start, end = r["evidence_window"]
        spans = [d["spans"][i] for i in indices]
        if any(not 0 <= a < b <= len(d["text"]) for a,b in spans):
            raise ValueError("Invalid annotated span")
        hits = sum(start <= a and b <= end for a, b in spans)
        coverage = ("unannotated" if not spans else "zero" if hits == 0
                    else "all" if hits == len(spans) else "some")
        rows.append(dict(document_id=doc_id, hypothesis_id=hyp_id, evidence_window=[start,end],
                         gold=r["gold"], predicted=r["predicted"], correct=r["gold"]==r["predicted"],
                         annotated_spans=len(spans), contained_spans=hits, coverage=coverage, reasons=reasons))

    flagged = [r for r in rows if r["reasons"]]
    total = diagnostics(rows)
    observed = diagnostics(flagged)
    budget = len(flagged)
    random_expected = {k: v * budget / len(rows) for k,v in total.items()}
    by_hyp = defaultdict(list)
    for r in rows:
        by_hyp[r["hypothesis_id"]].append(r)
    matched_random = Counter()
    for group in by_hyp.values():
        proportion = sum(bool(r["reasons"]) for r in group) / len(group)
        matched_random.update({k: v * proportion for k,v in diagnostics(group).items()})

    # Cluster-resample whole contracts for uncertainty in the observed lift over random.
    by_doc = defaultdict(list)
    for r in rows:
        by_doc[r["document_id"]].append(r)
    blocks = []
    for doc_id in sorted(by_doc):
        group = by_doc[doc_id]
        selected = [r for r in group if r["reasons"]]
        blocks.append((len(group), diagnostics(group)["incomplete_evidence"],
                       len(selected), diagnostics(selected)["incomplete_evidence"]))
    rng = random.Random(42)
    lifts = []
    for _ in range(5000):
        n, gaps, f, found = map(sum, zip(*rng.choices(blocks, k=len(blocks))))
        if f:
            lifts.append(found/f - gaps/n)
    lifts.sort()
    ci = [lifts[round(p*(len(lifts)-1))] for p in (0.025,0.975)] if lifts else None
    inputs = {p.relative_to(ROOT).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
              for p in (DATA, PREDICTIONS, Path(__file__).resolve())}
    return dict(inputs_sha256=inputs, target="At least one annotated span not fully contained in the top passage; requires a nonempty gold span set.",
                random_baseline="Exact expected counts for uniform sampling without replacement at the same total budget, or same budget within each hypothesis.",
                bootstrap="95% percentile interval for flagged minus population target proportion; resample 61 contracts with replacement, 5000 draws, seed 42.",
                flagged_precision_minus_uniform_interval=ci, all_cases=total, flagged=observed,
                unflagged=diagnostics([r for r in rows if not r["reasons"]]),
                uniform_random_expected=random_expected, hypothesis_matched_random_expected=matched_random,
                rows=rows)


if __name__ == "__main__":
    result = evaluate()
    OUTPUT.write_text(json.dumps(result, indent=2) + "\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in result.items() if k!="rows"}, indent=2))

