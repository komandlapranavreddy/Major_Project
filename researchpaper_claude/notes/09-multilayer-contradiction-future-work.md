# Future work: multi-layer contradiction detection (journal-paper scope)

Added 2026-09-26 from a planning discussion. Not part of the conference paper
(Configs A/B/C + calibration on ContractNLI, single-document hypothesis-vs-clause task).
This is the candidate journal-paper extension.

## The idea

The conference paper only checks one relationship: does a clause in *this* document
entail/contradict/not-mention *this* fixed hypothesis. Two more relationships are also
useful and currently unaddressed together:

1. Does clause X contradict clause Y **within the same document** (e.g. Section 3 says
   30-day payment terms, Section 12 says 45-day)?
2. Does clause X in document A contradict clause Y in **document B** (e.g. a new NDA vs.
   a company's standard template, or a base MSA vs. a later amendment)?

## Prior art per layer

- **Within-document**: *Better Call CLAUSE* (EACL 2026 Findings, arXiv 2511.00340).
  Perturbation-based benchmark, ~23,955 examples generated from CUAD + ContractNLI
  contracts (~12,869 from CUAD, ~11,086 from ContractNLI), 10 anomaly types split into
  "legal" (violates external statute/regulation) and "in-text" (conflicts with another
  part of the same document) variants. Human validation agreement 98.58%. Tests three
  capabilities: binary detection, contradiction-type classification, span+explanation.
  **This is directly reusable** as training/eval data for the within-document layer —
  filter to the in-text subset.
- **Cross-document**: *Clash-of-Leges* (ScienceDirect, bilingual IT/EN). Built from
  Italian Constitutional Court rulings — conflicts between statutory/constitutional
  articles, not contracts. 632 conflicting article pairs (1,010/126/127 train/val/test
  for conflict detection; smaller splits for explanation and reference-retrieval
  subtasks). Negative examples are real dismissed-claim pairs, not random pairing —
  worth copying that design choice if we build a contract analog.
  The September search did not identify a suitable public amendment-conflict benchmark. Later work inspected in the November review includes real master agreements and amendments in an internal dataset. Public availability, aligned contracts and labels need separate verification.

## Building the cross-document dataset cheaply

Opposite ContractNLI labels establish that unrelated agreements give different answers to the same question. They can support an exploratory term-comparison task. Verifying a conflict between agreements governing the same transaction requires linked documents, their applicable parties, dates and precedence, plus independent review of the interpretation. A valid amendment may intentionally supersede the original provision. Synthetic edits should be identified as synthetic. [Master-agreement and amendment study](https://aclanthology.org/2024.nllp-1.11/)

## Architecture

Same DeBERTa-small (or LegalBERT) classifier backbone as the conference paper's triage
model. Only the input pair changes per layer:
- Layer 1 (existing): (hypothesis, clause)
- Layer 2 (new): (clause, clause) from the same document
- Layer 3 (new): (clause, clause) from two different documents

An orchestrating agent (LangGraph — already planned in the roadmap for routing) decides
which layer(s) to run depending on what's being compared (one document vs. a set of
related documents) and merges hits from all three into a single report, e.g.: "this
clause conflicts with Section 12 (same document)" + "conflicts with Contract B's
equivalent clause (cross-document)" + "contradicts hypothesis H."

## Evidence needed before pursuing this extension

Layer-specific precedents do not establish that combining them is a new research contribution. An amendment study needs a separate, scoped prior-art search, a genuine linked corpus and adjudicated cases. The student-budget priority is the fixed-verdict citation experiment in the [current literature review](../literature_review.md). Multi-document comparison remains a future option.
