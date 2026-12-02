"""Replay the local citation selector on flat ContractNLI development text, without inference."""
import hashlib
import json
import logging
import random
import re
from pathlib import Path
from statistics import median

from .parsing.clause_parser import PageBlock, segment_clauses
from .vectorstore.bm25 import BM25, terms

ROOT = Path(__file__).resolve().parents[2]
PRED = ROOT / "results/document-nli/dev_predictions.json"
DATA = ROOT / "backend/data/contractnli/dev.json"


def candidates_for_window(text, start, end, hypothesis):
    window = text[start:end]
    clauses = segment_clauses([PageBlock(window.strip(), 1)])
    if not clauses:
        return [], None
    # The parser may normalize whitespace when merging fragments. Map every word
    # monotonically and reject a mapping if any non-whitespace text is skipped.
    bounds = []
    cursor = 0
    for clause in clauses:
        pattern = r"\s+".join(re.escape(word) for word in clause.text.split())
        match = re.compile(pattern).search(window, cursor)
        if match is None or window[cursor:match.start()].strip():
            raise ValueError("Clause did not align to its input window")
        bounds.append((start + match.start(), start + match.end()))
        cursor = match.end()
    if window[cursor:].strip():
        raise ValueError("Non-whitespace suffix lost")
    ranks = BM25(clauses).rank(terms(hypothesis), {c.id: i for i, c in enumerate(clauses)})
    selected = min(range(len(clauses)), key=lambda i: ranks.get(clauses[i].id, (float("inf"),))[0])
    return bounds, selected


def contained(bounds, spans):
    left, right = bounds
    return sum(left <= a and b <= right for a, b in spans)


def loss_by_contract(rows, contract_ids):
    """Paired loss of any-span coverage, conditional on a correct non-neutral verdict."""
    counts = {doc_id: [0, 0] for doc_id in sorted(contract_ids)}
    for row in rows:
        block = counts[row["document_id"]]
        block[0] += 1
        block[1] += row["window_hits"] > 0 and row["citation_hits"] == 0
    rng = random.Random(42)
    blocks = list(counts.values())
    estimates = []
    for _ in range(5000):
        cases, losses = map(sum, zip(*rng.choices(blocks, k=len(blocks))))
        if cases:
            estimates.append(100 * losses / cases)
    estimates.sort()
    return {
        "cases": len(rows),
        "contracts_with_loss": sum(loss > 0 for _, loss in blocks),
        "cases_with_loss": sum(loss for _, loss in blocks),
        "percentage_point_loss_interval": [estimates[round(q * (len(estimates) - 1))]
                                           for q in (0.025, 0.975)],
        "interval_method": "Paired percentile bootstrap over development contracts, 5000 resamples, seed 42.",
    }


def audit():
    data = json.loads(DATA.read_bytes())
    predictions = json.loads(PRED.read_bytes())["rows"]
    docs = {d["id"]: d for d in data["documents"]}
    rows = []
    for pred in predictions:
        doc_id, hyp_id = pred["document_id"], pred["hypothesis_id"]
        doc = docs[doc_id]
        text = doc["text"]
        annotation = doc["annotation_sets"][0]["annotations"][hyp_id]
        gold = annotation["choice"]
        assert gold == pred["gold"]
        window = pred["evidence_window"]
        assert 0 <= window[0] < window[1] <= len(text)
        # Ignore boundary whitespace only when testing complete annotation containment.
        spans = []
        for i in annotation["spans"]:
            a, b = doc["spans"][i]
            substring = text[a:b]
            if not substring.strip():
                continue
            spans.append((a + len(substring) - len(substring.lstrip()), a + len(substring.rstrip())))
        bounds, index = candidates_for_window(text, *window, data["labels"][hyp_id]["hypothesis"])
        selected = bounds[index] if index is not None and pred["predicted"] != "NotMentioned" else None
        rows.append(dict(document_id=doc_id, hypothesis_id=hyp_id, gold=gold, verdict=pred["predicted"],
                         window=window, citation=selected, candidates=len(bounds), gold_spans=len(spans),
                         whitespace_only_spans=len(annotation["spans"])-len(spans),
                         window_hits=contained(window, spans), citation_hits=contained(selected, spans) if selected else 0,
                         oracle_hits=max((contained(b, spans) for b in bounds), default=0)))
    assert len({(r["document_id"],r["hypothesis_id"]) for r in rows}) == len(rows) == 1037
    correct = [r for r in rows if r["gold_spans"] and r["gold"] == r["verdict"]]
    assert all(r["citation"] and r["citation_hits"] <= r["oracle_hits"] <= r["window_hits"] for r in correct)
    def summary(group):
        return dict(cases=len(group), window_any=sum(r["window_hits"]>0 for r in group),
                    citation_any=sum(r["citation_hits"]>0 for r in group),
                    best_single_candidate_any=sum(r["oracle_hits"]>0 for r in group),
                    window_all=sum(r["window_hits"]==r["gold_spans"] for r in group),
                    citation_all=sum(r["citation_hits"]==r["gold_spans"] for r in group),
                    best_single_candidate_all=sum(r["oracle_hits"]==r["gold_spans"] for r in group),
                    median_window_chars=median(r["window"][1]-r["window"][0] for r in group),
                    median_citation_chars=median(r["citation"][1]-r["citation"][0] for r in group))
    inputs = [DATA, PRED, Path(__file__).resolve(), ROOT / "backend/app/parsing/clause_parser.py",
              ROOT / "backend/app/vectorstore/bm25.py", ROOT / "backend/app/triage_model/document_infer.py"]
    return dict(method="Text-only replay on the development split; one logical page per contract. Reuse the application parser and BM25 rank with source-order ties. NotMentioned suppresses the citation. Complete span coverage ignores boundary whitespace and omits whitespace-only spans. Oracle uses annotations only to bound what one existing candidate could contain.",
                input_sha256={p.relative_to(ROOT).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in inputs},
                correct_evidence_verdicts=summary(correct),
                loss_in_correct_evidence_verdicts=loss_by_contract(correct, docs),
                by_correct_class={g:summary([r for r in correct if r["gold"]==g]) for g in ["Entailment","Contradiction"]},
                whitespace_only_span_occurrences=sum(r["whitespace_only_spans"] for r in rows),
                evidence_bearing_without_substantive_span=sum(r["gold"]!="NotMentioned" and not r["gold_spans"] for r in rows),
                false_mentions=sum(r["gold"]=="NotMentioned" and r["citation"] is not None for r in rows),
                rows=rows)


if __name__ == "__main__":
    logging.disable(logging.INFO)
    result = audit()
    PRED.with_name("citation_selection_dev.json").write_text(json.dumps(result, indent=2)+"\n", encoding="utf-8")
    print(json.dumps({k:v for k,v in result.items() if k!="rows"},indent=2))

