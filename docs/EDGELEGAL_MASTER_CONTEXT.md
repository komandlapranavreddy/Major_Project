# EdgeLegal master research and product context

Snapshot: 30 November 2026. This document orients an engineer, researcher or AI continuing the project. It summarizes the evidence found in the repository. It does not claim that every per-case result was independently reproduced.

## Read this first

EdgeLegal is a student major project with two linked workstreams. Its research evaluates NDA natural language inference, evidence retrieval, citations and confidence routing. Its website aims to provide practical workflows for NDAs, offer letters, freelance agreements and product terms, with source-linked findings and questions.

The user's product goal is a useful document workspace with readable evidence, PDF highlights, chat and clear navigation. These are product goals, not proof of commercial differentiation or legal reliability.

Use source artifacts for exact results and current code plus a fresh runtime test for live behavior. The paper remains a working draft.

- [Current product handoff](CURRENT_PRODUCT_HANDOFF.md)
- [Research history and decisions](EdgeLegal_Progress.md)
- [Working paper](../researchpaper_claude/paper_draft.md)
- [Literature review](../researchpaper_claude/literature_review.md)
- [Model 3 results](../results/document-nli-model3/MODEL3_RESULTS.md)
- [Temporary QA report](TEMP_REVIEW_QA_REPORT.md)

## Research task and boundaries

ContractNLI provides an NDA and a hypothesis. A system predicts Entailment, Contradiction or Not Mentioned and identifies evidence for evidence-bearing verdicts. Contradiction describes the relationship between the hypothesis and document. It is not automatically a conflict between two clauses.

A correct verdict, visibility of an annotated span, a semantically sufficient citation and an accurate PDF highlight are separate outcomes. A false mention is a gold Not Mentioned example predicted as Entailment or Contradiction. Macro F1 weights the classes equally. Multiple hypotheses come from one contract, so paired uncertainty estimates should account for contract grouping.

[ContractNLI](https://aclanthology.org/2021.findings-emnlp.164/) introduced document-level inference and evidence annotations for 607 contracts. Its authors already studied segmentation, evidence and exceptions. EdgeLegal builds on that established benchmark.

## Cohorts

| Cohort | Cases | Use and limitations |
| --- | --- | --- |
| Training | 423 contracts, 7,191 pairs | Model training and training-only features. |
| Development | 61 contracts, 1,037 pairs | Model selection, retrieval comparisons and exploratory diagnostics. Gold classes comprise 95 Contradiction, 519 Entailment and 423 Not Mentioned. |
| Matched test | 103 contracts, 1,751 pairs | Same-case comparison of the original document model and Model 3. Twenty previously inspected contracts were excluded. Earlier retrieval inspection also touched the official test split. |
| Full official test | 123 contracts, 2,091 pairs | Model 3 full-split result. Its denominator differs from the matched baseline. Prior inspections must be disclosed. |

Development data influenced model and experiment choices. The test-related inspection limits claims that all observations were untouched. [Project guide and cohort protocol](EdgeLegal_Project_Guide.md); [paper](../researchpaper_claude/paper_draft.md).

## Model and system inventory

| System | Role and status |
| --- | --- |
| Pretrained DeBERTa NLI | Earlier clause classifier and confidence-gate baseline. |
| ContractNLI fine-tuned DeBERTa | Clause-level verdict model tested on prepared and retrieved passages. |
| BGE-small and Chroma | Dense retrieval and indexing for experiments and local document workflows. |
| BM25 | Lexical retrieval control and a component of NDA chat retrieval. |
| Hybrid plus MiniLM reranker | Development retrieval experiment, combining dense and lexical rankings with reranking. |
| Rank-one and top-five logistic models | Combine frozen clause probabilities, retrieval distances, truncation and presence features into a document verdict. Tested on development. |
| Original document-level DeBERTa | Overlapping windows, evidence supervision and pooled contract-level verdict. Evaluated on development and matched test. |
| DocumentV2 Model 3 | DeBERTa-v3-large NLI backbone with learned evidence pooling, null representation and evidence statistics. Trained, evaluated and wired into local review. |
| Groq GPT-OSS 20B | Hosted model used in the 51-case pilot. Runtime provider configuration can differ. |
| Fixed and agentic lookup | Experimental reference lookup and model-directed search; evaluated on development diagnostics and a small pilot. |
| Offer, freelance and terms readers | Browser-side topic and phrase matching. They are product demos, not evaluated NDA model variants. |

Sources: [research progress](EdgeLegal_Progress.md), [five-clause experiment](../EXPERIMENT_REPORT.md), [Model 3 report](../results/document-nli-model3/MODEL3_RESULTS.md).

## Experiment chronology and results

### Prepared evidence and parser experiments

The fine-tuned clause classifier achieved 97.01% on prepared development inputs including annotated evidence for evidence-bearing cases. This is not an end-to-end retrieved-document result.

With the default parser and BGE rank-one clause, it got 534/1,037 development cases correct, or 51.49%. An oversized-clause split got 571/1,037, about 55.1%, and reduced inputs exceeding 512 tokens from 195 to one. It missed the predefined top-one evidence-hit criterion and remained opt-in.

A separate 20-contract exploratory diagnostic had 340 test pairs and reported 53.2% accuracy and ECE 0.440. At threshold 0.95, 303 predictions were accepted and 136 of those were wrong. Escalation was stubbed, so this is not an end-to-end gated LLM result. [Parser experiment](../results/oversized-clause-dev/report.md); [paper](../researchpaper_claude/paper_draft.md).

### Development retrieval comparison

These methods used the same 1,037 development pairs and a fixed clause classifier. Evidence visibility uses the 614 cases with gold annotated evidence.

| Retrieval | Correct | Accuracy | Contradictions caught / 95 | Visible evidence at rank one / 614 | Visible evidence top five / 614 |
| --- | ---: | ---: | ---: | ---: | ---: |
| BGE | 534 | 51.49% | 34 | 222 | 484 |
| BM25 | 613 | 59.11% | 39 | 348 | 521 |
| BGE + BM25 | 574 | 55.35% | 42 | 312 | 520 |
| Hybrid + MiniLM reranker | 604 | 58.24% | 49 | 370 | 520 |

BM25 led overall rank-one accuracy. Reranked hybrid caught more contradictions. The methods were not shown to have identical production accuracy on arbitrary documents. [Retrieval report](../results/oversized-clause-dev/report.md).

### Top-three and top-five approaches

Top-three rescue at 0.95 got 557/1,037 development cases correct. It fixed 96 errors and introduced 73 errors. A train-only text evidence scorer got 573 correct but missed its contradiction guardrail. Other top-three controls are recorded in the paper. [Paper results](../researchpaper_claude/paper_draft.md).

| Method | Development correct / 1,037 | Accuracy | Macro F1 | Contradictions / 95 | Not Mentioned / 423 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Rank-one DeBERTa | 534 | 51.49% | 0.4641 | 34 | 221 |
| Rank-one logistic | 568 | 54.77% | 0.4796 | 32 | 186 |
| Top-five logistic | 631 | 60.85% | 0.5579 | 40 | 203 |

The top-five combiner used frozen clause scores and BGE retrieval features. It exceeded overall and contradiction targets but missed the predefined Not Mentioned target, so this experiment did not proceed to held-out evaluation. [Five-clause report](../EXPERIMENT_REPORT.md).

### Original document-level model

The original document model combines overlapping windows with an evidence head and a pooled contract-level verdict. Its document-only benchmark made no hosted LLM calls.

| Cohort | Correct | Accuracy | Macro F1 | Contradictions caught |
| --- | ---: | ---: | ---: | ---: |
| Development | 893/1,037 | 86.11% | 0.8113 | 71/95 |
| Matched test | 1,560/1,751 | 89.09% | 0.8503 | 138/189 |

On development, the gain over the five-clause combiner was 25.27 percentage points, with a paired contract-bootstrap 95% interval of +21.70 to +28.93 points. Multiple design choices differed. On matched test the model missed 51 contradictions and made 79 false mentions. [Development comparison](../results/document-nli/comparison.json); [paper](../researchpaper_claude/paper_draft.md).

### DocumentV2 Model 3

Model 3 fine-tunes MoritzLaurer/DeBERTa-v3-large-mnli-fever-anli-ling-wanli at revision b3546ea6b0346eb6f8d5d68b13c7dc6d0376b3d7. It pairs a hypothesis with overlapping document windows under a 512-token pair limit and 192-token overlap. It uses an evidence head, pooled window representations, a learned null vector and evidence-score features.

The reported run used seed 2026 and three epochs on a Kaggle Tesla T4. Epoch 3 was selected on development accuracy with macro F1 as a tie-breaker.

| Cohort and model | Correct | Accuracy | Macro F1 | Contradictions caught | False mentions |
| --- | ---: | ---: | ---: | ---: | ---: |
| Development, original | 893/1,037 | 86.11% | 0.8113 | 71/95 | 74 |
| Development, Model 3 | 928/1,037 | 89.49% | 0.8427 | 73/95 | 57 |
| Matched test, original | 1,560/1,751 | 89.09% | 0.8503 | 138/189 | 79 |
| Matched test, Model 3 | 1,590/1,751 | 90.81% | 0.8691 | 145/189 | 74 |
| Full test, Model 3 | 1,883/2,091 | 90.05% | 0.8573 | 168/220 | 105 |

The matched comparison gained 30 net correct cases, or +1.71 percentage points, with paired contract-bootstrap 95% interval +0.57 to +2.86 points. Model 3 corrected 65 original errors and introduced 35, and still missed 44/189 matched-cohort contradictions. The changed backbone, overlap, pooling and training details were evaluated together. An ablation is needed to isolate individual contributions.

The full official split differs from the matched cohort. The split was previously inspected in earlier diagnostics. The citation audit below examined the original model, not Model 3.

Sources: [Model 3 report](../results/document-nli-model3/MODEL3_RESULTS.md), [summary](../results/document-nli-model3/final/model3-seed2026-stride192/summary.md), [paired comparison](../results/document-nli-model3/final/model3-seed2026-stride192/paired_comparison.json), [manifest](../results/document-nli-model3/final/model3-seed2026-stride192/manifest.json).

### Evidence and error audits

Among 544 correctly classified development examples requiring evidence, the original model's top window contained a complete annotated span in 511 cases. Its selected single clause retained a complete span in 406. All 105 lost cases had an alternative clause in the same window containing a complete span. Requiring every gold span gave 394 window cases and 309 selected-clause cases.

This was a flat-text offline replay, treating each contract as one logical page. It measured span containment, not independent semantic support or PDF highlight correctness. The equal-reading-budget selector comparison and independent support review remain open. [Citation replay](../results/document-nli/citation_selection_dev.json); [paper](../researchpaper_claude/paper_draft.md).

On matched test, 39 of the original model's 51 missed contradictions had every annotated span in its highest-ranked window. An exploratory close read of 12 misses and four controls involved one AI reviewer with known labels. It cannot establish dataset-wide label noise or the cause of a pooled verdict. [Error audit](../results/held-out/contradiction_error_analysis.json).

### Lookup and context budget

The reference audit found a unique target in another clause for 47 of 164 cases with a numbered reference-like phrase in the top BGE result. Following all direct references recovered nine rank-one evidence misses, all Entailment. It did not measure final verdict improvement. [Audit](../results/oversized-clause-dev/report.md).

A deterministic lookup trigger flagged 205/1,037 development cases and identified 2/20 cases combining a wrong verdict and incomplete evidence. It did not execute a new verdict. It was not adopted for automatic routing. [Trigger audit](../results/document-nli/lookup_trigger_audit.json).

At a 2,000-byte excerpt budget, reranked hybrid exposed contradiction evidence in 43/95 cases versus 32/95 for BM25. At 6,000 bytes both exposed evidence in 70/95. Evidence coverage is separate from final verdict accuracy. [Budget audit](../results/reference-rag-dev/context_budget.json).

In a targeted 14-case development pilot, the original document model, top-five RAG, fixed lookup and agentic lookup got 12, 9, 7 and 6 verdicts correct. The agent requested no follow-up on eight selected missing-evidence cases and got all eight wrong. This selected pilot is too small for a general ranking. [Pilot data](../results/reference-rag-dev/hard_live.json).

### Confidence routing and Groq pilot

The 51-case development pilot covered three contracts and used GPT-OSS 20B through Groq. Arms used the same retrieved context and prompt, reusing provider answers.

| Arm | Correct / 51 | Accuracy | Logical LLM calls |
| --- | ---: | ---: | ---: |
| A, Groq every case | 33 | 64.7% | 51 |
| B, pretrained NLI gate | 29 | 56.9% | 12 |
| C, fine-tuned NLI gate | 23 | 45.1% | 9 |

C skipped 42 calls but 24 accepted verdicts were wrong. Median Groq response was 0.81 seconds in this pilot, with pacing dominating total run time. The small sample does not establish savings at matched accuracy. The full matched held-out hosted comparison remains pending. [Pilot report](../results/groq-pilot-20261110/report.md); [routing manifest](../results/held-out-routing/manifest.json).

## Literature and differentiation

The local literature review is bounded, not a systematic search of every publication.

- [ContractNLI](https://aclanthology.org/2021.findings-emnlp.164/) introduced the benchmark and evidence task. EdgeLegal's models and diagnostics build on it.
- [DocInfer](https://aclanthology.org/2022.emnlp-main.51/) already studies document-level inference and evidence selection. Cohorts and evidence metrics must be aligned before comparing published scores.
- [LegalBench-RAG](https://arxiv.org/abs/2408.10343) already evaluates legally relevant retrieval. EdgeLegal's 105-case citation-loss finding is a within-system observation for its original-model route.
- LegalWiz and routing papers provide prior examples of contradiction mining, confidence gates and model routing. Their tasks differ from EdgeLegal's NDA/hypothesis benchmark. See the [literature review](../researchpaper_claude/literature_review.md).
- On-premises document review and cited legal RAG also have precedent. Zero hosted calls in a benchmark is a bounded inference-path observation, not proof of complete privacy or compliance.

A possible paper contribution is a controlled fixed-verdict comparison of evidence loss between a model window and reviewer-facing citation at an equal reading budget, followed by independent support review. The reported 105 losses are already measured. A better selector, its generalization and independently judged support are not yet established.

## Website architecture and pages

The frontend uses React, TypeScript, Vite and Tailwind. FastAPI uses PyMuPDF, SQLite, Chroma and the project's model and retrieval code. Check source and runtime before changing interfaces.

NDA upload saves the PDF locally, extracts and segments text, and indexes clauses. Model 3 analyzes the full extracted document against checklist hypotheses. Its top evidence window is mapped to PDF pages and citations. The chat path separately retrieves using lexical BM25 and semantic search, uses recent conversation context and may call Groq for rewriting or answers.

| Route | Purpose |
| --- | --- |
| / | Landing page and product entry. |
| /dashboard | Workspace and links to document tools. |
| /review/nda | Local NDA upload, Quick or Full checks, findings, PDF, chat and tools. |
| /review/sample-nda | Bundled fictional NDA and prewritten findings. |
| /review/terms | Browser-side pasted terms matching and source text. |
| /review/offer | Browser-side offer PDF matching and narrow promise check. |
| /review/freelance | Browser-side agreement matching and question/email draft. |
| /compare | Side-by-side extracted wording from offer PDFs. |
| /reviews and /reviews/:id | Explicitly saved local NDA reviews, questions and original PDF. |
| /app | Older single-statement analysis. |
| /history | Single-statement analysis history, separate from saved NDA reviews. |
| /analytics | Single-statement history analytics. |
| /research and /privacy | Research metrics and document-processing information. |

The user could not find two recent PDFs on History. Saved NDA reviews use My reviews instead. Their actual saved records were not inspected in the last session. The cross-navigation confusion remains open. Offer, freelance and terms tools do not currently share the NDA chatbot.

## NDA review and saved snapshots

Quick is the default and uses eight IDs: nda-1, nda-3, nda-4, nda-7, nda-8, nda-12, nda-16 and nda-19. Full uses the 17 canonical ContractNLI checks. Research definitions remain the source for both.

The status card shows upload/indexing, preparation, current check, elapsed time, completed count, local wait estimate where applicable, slow-check feedback and success/failure totals. Stop waits for the current request and Resume continues the same upload. A hung request can leave Stop waiting indefinitely.

Add question opens an inline editable draft. Ask chatbot directly sends a draft of up to 600 characters to the NDA chat. Double-check runs a wider search and shows per-finding loading and error feedback. These recent changes passed a frontend build but need end-to-end browser verification. A repeat double-check can return the same result, making completion unclear.

Saved requests include a scope profile and validate its exact unique finding IDs and question IDs. Older clients default to Full and older 17-check snapshots reopen as Full. The browser print flow exports review content.

## Privacy and configuration

NDA uploads, indexes and explicitly saved snapshots use local backend storage. NDA chat, wider checks and explanations can send questions, recent conversation context and selected excerpts to Groq. Do not describe every feature as offline or claim unmeasured provider retention.

Local deletion is designed to remove the associated PDF, index collection and database rows. Provider records, backups and downloaded reports are separate. The privacy page describes the existing flows.

The Model 3 checkpoint is under results/document-nli-model3/final/model3-seed2026-stride192. The engine setting auto selects Model 3 when present, model3 requires it, and legacy selects the earlier pipeline. Inspect backend/app/agent/live_service.py for precedence. Local review endpoints require the enabled local server and loopback access. Do not include credentials or environment-file contents in handoffs.

## Measured CPU latency

Real isolated FastAPI benchmark runs used the actual checkpoint on an Intel Core i7-1355U with CPU PyTorch. Totals include upload/indexing.

| Fixture | Scope | State | Total |
| --- | --- | --- | ---: |
| Bundled two-page NDA | Quick | Cold | 63.045 s |
| Bundled two-page NDA | Quick | Warm | 17.901 s |
| Public Actuate/Open Text four-page NDA | Quick | Warm | 357.484 s |
| Public Actuate/Open Text four-page NDA | Full | Warm | 827.778 s |

The cold bundled first result arrived 36.959 seconds after upload began. Public Full first result arrived after 49.720 seconds. Other hardware and documents can differ. [Per-check timings and estimate method](TEMP_REVIEW_QA_REPORT.md).

The current reviewer uses one window per inference batch. CPU batching, thread tuning, safe caching and quantization are ideas to benchmark, not verified optimizations. Retrieval-only model inputs would alter the evaluated workflow and need separate accuracy and citation validation.

## Design and user priorities

The user wants warm light mode, charcoal and green dark mode, frosted glass, uncluttered layouts, compact collapsible navigation and a clear Home route. The latest changes added a translucent landing navbar, workspace Home links and green/charcoal landing colors. The frontend build passed. The latest visual changes need browser verification in both themes and at mobile sizes.

The user supplied an animated WebGL gradient and liquid-glass component as visual references. Their placement was discussed for the landing hero, dashboard welcome area, final CTA and selected controls. The animated WebGL background has not been integrated. Provide reduced-motion and no-WebGL fallbacks if it is implemented.

The user previously requested explicit Entailment, Contradiction and Not Mentioned labels and roughly 7–8 checks. Quick addresses the count. The cards currently translate some labels to Possible support, Possible conflict and Not found.

## Verification and open work

The [QA report](TEMP_REVIEW_QA_REPORT.md) records route-by-route checks, desktop and mobile runs, real Groq smoke testing, isolated real Model 3 runs, and simulated slow, failure, retry, stop and resume behavior. A fictional Quick review was saved, reopened, edited and deleted using the real API. Full inference was timed in isolation. One live Full review through saving and actual PDF export remains unverified.

The latest question, chatbot and visual changes passed builds but were not browser-verified after the last edits. The Model 3 checkpoint and predictions matched the locked manifest in the prior handoff, while supplied training/runner script hashes differed. Full live adapter parity with the benchmark has not been established.

Next work includes verifying recent UI behavior, clarifying My reviews versus History, handling hung requests, measuring performance changes without losing verdict or evidence quality, controlled citation comparison, independent support review and a properly matched hosted routing evaluation if still desired.

## Source map and remaining audit gaps

- [Research progress](EdgeLegal_Progress.md) preserves dated experiments and decisions.
- [Paper draft](../researchpaper_claude/paper_draft.md) records methods, tables and pending work.
- [Literature review](../researchpaper_claude/literature_review.md) and researchpaper_claude/notes contain prior-work analysis.
- [Model 3 report](../results/document-nli-model3/MODEL3_RESULTS.md) and the final Model 3 directory contain checkpoint metadata, predictions and paired results.
- [Original model comparison](../results/document-nli/comparison.json), results/held-out, results/oversized-clause-dev, results/reference-rag-dev and results/groq-pilot-20261110 preserve experiment outputs.
- [Product handoff](CURRENT_PRODUCT_HANDOFF.md) and [QA report](TEMP_REVIEW_QA_REPORT.md) contain implementation context and real versus simulated test details.

This master document cross-checks representative headline results against saved summaries and comparison artifacts. It does not reproduce inference, audit every per-case result, identify every abandoned run, independently review every cited paper, or inspect the user's current private records. Check the underlying artifact and environment before publication, privacy or deployment claims.

## Detailed source records

The following integrated source records preserve methods, tables, interpretation and dated decisions for a self-contained research handoff. They are historical snapshots. Where their dated statements about the current product, default model, or pending work conflict with the current sections above, use the current sections and verify the code. Numerical claims remain scoped to the dataset and conditions stated in their original record.

### Original research chronology and implementation decisions

Dated research log. Dated statements about active defaults and pending work reflect their original date; use the current product section above for today's website.

Original source: [EdgeLegal_Progress.md](EdgeLegal_Progress.md)

> Current product update, 30 November 2026. See [Latest product and engineering handoff](CURRENT_PRODUCT_HANDOFF.md) for the Quick and Full NDA reviews, saved reviews, chatbot, UI changes, benchmarks, verification and open work. Older material in this file is historical where it conflicts.

# EdgeLegal research handoff

**Product update, 30 November 2026:** Model 3 has been wired into the local website, with an actual checkpoint API smoke test. Full benchmark parity and the current browser workflow remain unverified. See [Current Product Handoff](CURRENT_PRODUCT_HANDOFF.md) for current routes and the user's unresolved issues. The experiment results below retain their original evaluation context.

Research record updated **25 November 2026**. The entries below document experiments and decisions at their stated dates. Live website behavior subsequently changed; see the current product handoff above. The [Project Guide](EdgeLegal_Project_Guide.md) records the original scope and intended A/B/C comparison. The [paper draft](../researchpaper_claude/paper_draft.md) is a working manuscript. Use code and saved run artifacts to verify claims.

## Current results at a glance

The retrieval comparisons use the same **1,037 ContractNLI development
pairs from 61 contracts**. The default parser and fine-tuned DeBERTa
checkpoint are fixed. Only the first clause from each ranking is used
for the verdict.

| Retrieval method | Correct / 1,037 | Contradictions caught / 95 | Correct Not Mentioned / 423 |
|---|---:|---:|---:|
| BGE baseline | 534 (51.49%) | 34 | 221 |
| BM25 | **613 (59.11%)** | 39 | **237** |
| BGE + BM25 (Hybrid) | 574 (55.35%) | 42 | 208 |
| Hybrid + MiniLM reranker | 604 (58.24%) | **49** | 213 |

The earlier **55.26% (573/1,037)** used a learned text filter to decide
when to override a BGE rank-one verdict. The saved **97.01%** used prepared
premises that include annotated evidence for Entailment and Contradiction.
The [experiment report](../results/oversized-clause-dev/report.md) gives the
input conditions, metrics, and reproduction steps for each run.

**Research decision at the time.** The verified BGE five-clause classifier reached 60.85% and
missed the Not Mentioned gate. BM25 is available as an opt-in live mode.
The default remains BGE with one-clause DeBERTa and the 0.95 gate.
Document-level DeBERTa reached **893/1,037 (86.11%)** on development
and **1,560/1,751 (89.09%)** on the primary held-out cohort without
LLM calls. BM25 with reranking and the matched held-out routing
comparison remain pending. The cross-reference
audit is complete. A model-controlled lookup agent is available as an
experimental opt-in. Its development comparison is below.

### 22 November 2026 — held-out contradiction error analysis

Reconciled the 1,751 saved document-model predictions with the original annotations for the 103 evaluated contracts. Of 189 gold contradictions, the model caught 138 (73.0%), called 25 Entailment and called 26 Not Mentioned. The top window contained zero / some / all complete annotated spans in 8 / 19 / 111 correct cases and 8 / 4 / 39 misses. Restricted use accounted for six misses in seven cases, all called Entailment.

A deterministic close reading covered 12 misses and four correct controls. Contracts 565 and 451 both produced the same wrong restricted-use verdict. In 565 the exception was elsewhere in the contract. In 451 the rule, exception and definition were in the top passage. The saved review distinguishes computed coverage from exploratory judgments, including potential label ambiguities. The audit used saved predictions only and made no changes to the model, routing or benchmark labels.

**Research decision.** Test any proposed exception or definition lookup on development data against rereading the same passage. Count regressions as well as recoveries. The held-out cases informed the proposal and cannot serve as independent confirmation of it. [Paper table and examples](../researchpaper_claude/paper_draft.md#where-the-document-model-missed-contradictions) · [Case IDs, offsets and review notes](../results/held-out/contradiction_error_analysis.json)

### 22 November 2026 — should a second lookup be triggered?

**Decision. Keep this trigger out of automatic routing.** On 1,037 development pairs from 61 contracts, it would request 205 lookups (19.8%). It flagged 39 of 170 passages missing at least one annotated span (22.9% recall), leaving 131 unflagged. Only 2 of the 20 cases with both a wrong verdict and incomplete evidence were flagged. Of the 205 flagged verdicts, 179 (87.3%) were already correct.

The rule was fixed before scoring. It reads the hypothesis and the document model’s saved top passage. It flags explicit pointers to numbered provisions or, for sharing and restricted-use hypotheses, selected terms such as “Representatives” or “Residuals” without a locally recognized definition. The check uses textual patterns and can miss paraphrases. A coverage gap requires at least one gold span that is only partly visible or entirely outside the window. The 423 Not Mentioned cases have no annotated spans and still count toward lookup cost.

| Outcome among 205 proposed lookups | Trigger | Uniform random, expected | Random within the same hypotheses, expected |
|---|---:|---:|---:|
| Missing one or more annotated spans | 39 | 33.6 | 37.0 |
| Zero complete spans in an evidence-bearing case | 4 | 9.1 | 8.0 |
| Wrong verdict and incomplete evidence | 2 | 4.0 | 3.4 |
| Already correct verdict | 179 | 176.5 | 177.9 |

The trigger found incomplete evidence in 19.0% of its selections versus 16.4% for uniform random. The difference was +2.6 percentage points (95% contract-bootstrap interval −3.5 to +10.6). Matching the number of selections per hypothesis reduced the observed advantage to about two cases. The small difference gives little reason to request an extra lookup on one in five cases with this policy. No lookup or reclassification was executed, so recovered verdicts and accuracy gains were unmeasured. The held-out review inspired the rule and was excluded from scoring.

Reproduce offline from the repository root with `python -m backend.app.evaluate_lookup_trigger`. [Frozen trigger and evaluator](../backend/app/evaluate_lookup_trigger.py) · [All 1,037 case decisions and comparison counts](../results/document-nli/lookup_trigger_audit.json)

### 22 November 2026 — paper scope and citation baseline

Reviewed all 14 local research PDFs (12 distinct works) and checked additional direct competitors. PAKTON tests ContractNLI, DocInfer studies evidence selection on that benchmark, and Attribute or Abstain already evaluates evidence quality alongside answers. The [updated literature review](../researchpaper_claude/literature_review.md) maps each local paper to a measured EdgeLegal result, an open question or a resource constraint.

**New development result.** Of 544 correct verdicts requiring evidence, the saved top window contained a complete annotated span in 511 cases and the selected clause contained one in 406. In every one of the 105 losses, an alternative clause in the same window contained a complete span. The 105 cases span 42 contracts. The stricter all-spans measure fell from 394 to 309, and 381 could be covered by an ideal single clause. The analysis used flat text, one logical page per contract, zero model inference and zero hosted calls. This was an offline diagnostic of the opt-in document route. PDF localization and semantic support require separate validation.

**Decision.** Prioritize a fixed-verdict, equal-reading-budget citation experiment followed by independent support checks. Further model training and the paused hosted benchmark are optional for this paper question. Any held-out result informed by earlier error inspection must be identified as retrospective. Reproduce the development diagnostic from the repository root with `python -m backend.app.audit_citation_selection`. [Per-case decisions](../results/document-nli/citation_selection_dev.json) · [Paper result](../researchpaper_claude/paper_draft.md#from-evidence-window-to-selected-citation)

The text replay was independently checked against the actual document reviewer's citation path on all 1,037 cases by injecting the saved verdict and window while bypassing encoder inference. All emitted quote texts matched after whitespace normalization, including citation suppression for Not Mentioned. An independent offset calculation reproduced the counts. The paired 95% contract-bootstrap interval for the loss of any-span coverage among the 544 correct evidence-bearing verdicts was 15.2–23.5 percentage points.

### 25 November 2026 — DeBERTa-large Model 3 experiment

The candidate uses a pinned DeBERTa-v3-large NLI backbone, 512-token windows with 192-token overlap, evidence supervision, and a learned representation for weak or absent evidence. It uses the same 7,191 training and 1,037 development pairs as the document baseline. The run compares the combined changes as one candidate. It does not measure the effect of any one component.

Kaggle assigned a Tesla T4 to the private [smoke notebook](https://www.kaggle.com/code/saimanideepkatta/edgelegal-model3-smoke). Version 1 processed 96 representative training pairs in 210 seconds and processed the longest training contract. The validation check exposed missing offsets for the smoke development cases. Version 2 prepares those offsets and adds the planned 32 development predictions. Full training uses separate Kaggle sessions to publish checkpoints with model, optimizer, learning rate, precision scaler, random state, and the position in the shuffled epoch. A new session mounts the preceding notebook's output and resumes at an optimizer step boundary. Selection uses development accuracy and macro F1. Evaluation reports the official 2,091 test pairs and a separate paired comparison on the same 1,751 pairs as the original model.

Smoke version 2 passed. The 96 training cases took 209.7 seconds, with 12 optimizer updates and zero skipped updates. The longest training contract used 37 windows. Peak allocation was 9.71 of 14.56 GiB, and 32 development predictions took 26.0 seconds. The [first training segment](https://www.kaggle.com/code/saimanideepkatta/edgelegal-model3-segment-01) finished 640 of 7,191 epoch-one training cases in 1,330 seconds with 80 optimizer updates and zero skips. Kaggle published its resume checkpoint. The [next segment](https://www.kaggle.com/code/saimanideepkatta/edgelegal-model3-segment-02) mounts that output. [First segment metrics](../results/document-nli-model3/segment-01/model3-seed2026-stride192/progress.json)

The second Kaggle segment restored the training state and resumed epoch 1 at case 641. Epoch 1 finished with 899 optimizer updates and no skipped updates. Total training and development compute was about 4 hours 6 minutes. Model 3 scored 889/1,037 (85.73%) and macro F1 0.8011 against the original model's 893/1,037 (86.11%) and macro F1 0.8113. It caught 73/95 contradictions versus 71/95, and made 77 false mentions versus 74. It corrected 36 baseline errors and introduced 40. The first-epoch candidate missed the overall and macro F1 criteria. The epoch 1 notebook completed and published its outputs. The epoch 2 notebook has been submitted. [Epoch 1 results](../results/document-nli-model3/segment-02/model3-seed2026-stride192/progress.json) · [Epoch 2 run](https://www.kaggle.com/code/saimanideepkatta/edgelegal-model3-segment-03)

Epoch 2 scored 916/1,037 (88.33%), with macro F1 0.8237, 69/95 contradictions, and 65 false mentions. It improved overall accuracy, macro F1, and false mentions relative to the original model. Contradiction recall fell by two cases. [Epoch 2 run](https://www.kaggle.com/code/saimanideepkatta/edgelegal-model3-segment-03)

Epoch 3 scored 928/1,037 (89.49%), with macro F1 0.8427, 73/95 contradictions, and 57 false mentions. It corrected 45 original-model errors and introduced 10. The notebook selected epoch 3 by development accuracy and locked its checkpoint before scoring the test set. [Final training and test run](https://www.kaggle.com/code/saimanideepkatta/edgelegal-model3-segment-04)

**Completed comparison.** On the same 1,751 test cases as the original base model, Model 3 scored 1,590/1,751 (90.81%) versus 1,560/1,751 (89.09%), a paired gain of 1.71 percentage points (95% contract-bootstrap interval +0.57 to +2.86). It fixed 65 errors and introduced 35. Macro F1 rose from 0.8503 to 0.8691, contradictions caught rose from 138/189 to 145/189, and false mentions fell from 79 to 74. On the full 2,091-case official split, Model 3 scored 1,883/2,091 (90.05%) with macro F1 0.8573 and 168/220 contradictions. The paired comparison and full-split result have distinct denominators. Training, development and test scoring took about 13 hours 7 minutes of measured GPU compute, excluding queueing and artifact publication. Model 3 is the strongest evaluated verdict candidate in this project. Citation and app integration checks for the larger checkpoint remain open. [Paired comparison](../results/document-nli-model3/final/model3-seed2026-stride192/paired_comparison.json) · [Run manifest](../results/document-nli-model3/final/model3-seed2026-stride192/manifest.json)

The [notebook builder](../kaggle_training/model3/build_kaggle.py) packages the readable trainer and the preserved development baseline. The [paired evaluator](../kaggle_training/model3/compare_predictions.py) reproduced the original 893/1,037 development and 1,560/1,751 test results in self-comparisons, then verified the new predictions on those pairs. The selected checkpoint, prediction files and summary match their recorded SHA-256 hashes. [Verified checkpoint](../results/document-nli-model3/final/model3-seed2026-stride192/document_v2_seed2026_stride192.pt) · [Smoke metrics](../results/document-nli-model3/smoke/model3-seed2026-stride192/smoke-training/smoke.json)

## Project brief for the incoming engineer


EdgeLegal is a major-project prototype and research study for reviewing
non-disclosure agreements. It checks a statement, such as whether a party
can share confidential information with a third party, against the contract.
The expected verdict is **Entailment**, **Contradiction**, or **Not Mentioned**.
The paper studies how retrieved evidence affects a small classifier's
reliability and whether an LLM can be reserved for cases that need it.
The task is a statement against one contract. Within-contract clause
conflicts and conflicts across documents are separate future work.

The app accepts a PDF, extracts text, splits it into clauses, embeds the
clauses with BGE, and indexes them in ChromaDB. LangGraph runs retrieval,
triage, and escalation. The fine-tuned DeBERTa scores the first retrieved
clause against the hypothesis. The live gate accepts its prediction at
confidence ≥ 0.95 and calls Groq below that threshold. The live LLM can
receive several clauses. The benchmark runner uses ContractNLI's supplied
text and shares the core workflow. The offline parser and top-three
evaluators bypass the LLM to isolate classifier behavior.

The dataset has **607 NDAs and 17 fixed hypotheses**. Labels describe
the whole contract, even though DeBERTa currently sees only one clause.
Entailment and Contradiction have annotated spans. A single unrelated
clause cannot establish that the whole contract is silent. That distinction
explains why retrieving extra clauses improved contradiction recall in our
experiments but sometimes overrode correct Not Mentioned verdicts.

**Repository and file map.** The local work is in `EdgeLegal_CodeBase`.
`backend/app/agent/` contains the live graph and routing nodes.
`backend/app/triage_model/` contains model loading, scoring, and the
local checkpoint directory. `backend/app/parsing/` and
`backend/app/vectorstore/` contain segmentation and retrieval.
`frontend/` is the demo. `backend/app/evaluate_*.py` contains
offline experiments and `results/` contains their artifacts.
The personal GitHub repo is [Manideep220305/EdgeLegal](https://github.com/Manideep220305/EdgeLegal).
It began as a snapshot. The shared folders contain later local changes and
local-only data and weights. Use those folders for this assignment and
check the working tree before editing.

**Assignment boundary.** The immediate job is the offline classifier
experiment in the [implementation handoff](#implementation-handoff-multi-clause-contract-classifier).
Complete the training and development comparison before changing the
live app or running the final A/B/C comparison. The original parser stays
the baseline. The oversized-clause parser was tested as an opt-in variant.
The top-three and text-filter results also came from offline variants.

**Research status.** The paper already has development evidence that the
classifier often changes a wrong answer when given annotated text. The
current research contribution is the paired analysis of evidence retrieval,
visibility after truncation, and classifier errors. The small Groq pilot
checks feasibility and exposes failure modes. A final claim about saving
LLM calls while preserving accuracy still requires the matched held-out
evaluation. Keep the paper, saved results, and app behavior distinct when
reporting progress.

## Current system

- The live app and research runner share the LangGraph workflow. BGE and ChromaDB rank clauses. DeBERTa-v3-base judges the highest-ranked clause against the hypothesis. The current gate accepts at confidence **≥ 0.95** and escalates lower-confidence cases. The live escalation provider is Groq.
- Config A sends every case to the LLM. Config B uses the off-the-shelf `cross-encoder/nli-deberta-v3-base` as the gate. Config C uses that backbone fine-tuned on ContractNLI. The original guide proposed a ContractNLI-specific existing checkpoint for B. The implemented B uses general NLI weights.
- The original structural parser is the default in the app and standard experiment runner. The new `split_oversized=True` option splits clauses above 2,000 characters and is exercised by the [paired evaluator](../backend/app/evaluate_oversized_clauses.py). Existing indexes have not been migrated. Top-three classification, an evidence-aware gate, and retrieval-style retraining remain proposals.

## What was run and decided

| Run | What it establishes |
|---|---|
| [Saved prepared-input development evaluation](../backend/app/triage_model/dev_eval_results.json) | 97.0% classifier accuracy on 1,037 cases. Entailment and Contradiction use annotated evidence. The current evaluator uses document text for Not Mentioned. This is a separate input condition from retrieval. Exact original Kaggle preprocessing still needs provenance verification. |
| September pilots and diagnostics | The matched two-contract test smoke run scored 26/34 for [A](../results/A_no_triage_20260927T140411+0000.json), 18/34 for [B](../results/B_pretrained_triage_20260927T140547+0000.json), and 26/34 for [C](../results/C_finetuned_triage_20260927T140710+0000.json). The [20-contract C diagnostic](../results/C_finetuned_triage_20260927T143308+0000.json) scored 181/340 with stubbed escalation according to the run notes. Grouped recalibration reduced ECE from 0.440 to 0.040 with Platt scaling, with no scores above 0.7 after calibration. The later matched 20-contract Groq attempt stopped at the quota cap. |
| [November Groq A/B/C pilot](../results/groq-pilot-20261110/report.md) | Matched on 51 cases from three **development** contracts. A got 33 correct, B 29, and C 23. C accepted 42 cases automatically and got 24 of those wrong. A single Groq response per case was reused for escalations under an identical prompt without the classifier hint. This pilot used a separate harness. The standard runner still passes the classifier hint in B/C. |
| [Paired parser experiment](../results/oversized-clause-dev/report.md) | Same 1,037 development cases in both arms, top-one retrieval, same fine-tuned model, zero Groq calls. Splitting reduced inputs over 512 tokens from 195 to 1 and improved classifier accuracy from 51.5% to 55.1%. Top-one annotated evidence hits fell from 256 to 218 of 614. The change failed the agreed requirement to improve evidence hits, so the original parser stays the default. The split result is classifier-only. |

The older **73.1%** diagnostic was inclusion anywhere in a gap-filtered set, conditional on the evidence being mappable. It is a different metric from top-one evidence hits and cannot be used as an accuracy ceiling. Also, a long top-ranked clause can contain an annotated span outside DeBERTa's 512-token input. The parser experiment measured containment and truncation separately. It did not measure whether each evidence span survived truncation.

## Why the sequence changed

The original plan moved from training to a full matched A/B/C comparison. The pilots showed that the 0.95 gate can accept many wrong verdicts, and a full Groq run is constrained by token quota. We paused the full comparison to find where the classifier loses accuracy. The parser experiment was a controlled check of one observed problem, an entire 14,464-character contract being indexed as one clause. Its mixed result does not establish an improved production pipeline.

**Evidence diagnostic complete (2026-11-10).** The [saved results](../results/oversized-clause-dev/evidence-visibility.json) reuse all 1,037 pairs per arm. Of the 614 cases with annotations, at least one full annotated span survived tokenization in 222 baseline cases and 218 split-parser cases. The baseline had 33 evidence hits fully cut by truncation and one partially cut. Annotated inputs corrected 278 of 301 baseline Entailment/Contradiction errors and 208 of 228 split-parser errors. In the baseline, they corrected 202 of 215 errors whose evidence mapped to a clause outside rank one, and 45 of 55 errors where at least one span was already visible. Supplying the annotated spans can change the verdict even when a retrieved clause contains one full span. This annotation-assisted diagnostic does not estimate live accuracy or show that top-three retrieval will recover the evidence.

The annotated-input rerun covered 321 distinct errors across both arms with the same checkpoint. No new retrieval run or Groq calls were needed. Not Mentioned has no positive annotated span and was excluded from that rerun. On the 423 gold Not Mentioned cases, the baseline made 202 errors and the split parser made 238. That is separate from the reduction in false Not Mentioned verdicts on actual Entailment or Contradiction cases.

**Top-three development experiment complete (2026-11-10).** The [offline evaluator](../backend/app/evaluate_top_three.py) ran on all 1,037 cases with the default parser, the same checkpoint, and zero Groq calls. Rank one matched the saved baseline. Visible annotated evidence rose from 222 to 391 of 614 cases. At the primary 0.95 override threshold, accuracy rose from 534/1,037 (51.5%) to 557/1,037 (53.7%). The rule fixed 96 errors, introduced 73, and changed 16 wrong verdicts to a different wrong verdict. Contradiction recall rose from 34/95 to 47/95, while gold Not Mentioned recall fell from 221/423 to 148/423. The paired contract-bootstrap interval for the accuracy change was −0.87 to +5.30 percentage points. See the [comparison report](../results/oversized-clause-dev/report.md#top-three-development-comparison) and [per-case data](../results/oversized-clause-dev/top-three.json).

**Stricter override experiment complete (2026-11-10).** On the same 1,037 cases, requiring both extra clauses to agree at confidence ≥ 0.95 cut new errors from 73 to 6. It scored 551/1,037 and found 39/95 contradictions, versus 557/1,037 and 47/95 for the unrestricted rescue rule. Keeping the selected alternate within the existing 15% retrieval-distance band cut new errors to 48 and scored 555/1,037 with 44/95 contradictions. Both improved gold Not Mentioned recall relative to unrestricted rescue, but neither improved its overall accuracy. See the [report](../results/oversized-clause-dev/report.md#stricter-override-comparison) and [per-case decisions](../results/oversized-clause-dev/strict-overrides.json). The experiment replayed cached scores with no model reruns or Groq calls.

**Evidence verifier complete (2026-11-10).** A logistic regression model used retrieval distance, clause rank and agreement, DeBERTa confidence, token length, and lexical overlap. Training labels required a visible annotated span and a correct candidate verdict. Neither annotation visibility nor the gold verdict was an input. Five folds held out whole contracts within the development split. At a fixed 0.50 cutoff, the verifier got 553/1,037 correct versus 551/1,037 for agreement. Both introduced six errors, but the verifier caught 36/95 contradictions versus 39/95 for agreement. The verifier failed the contradiction guardrail. See the [report](../results/oversized-clause-dev/report.md#evidence-verifier-comparison) and [folds and per-case decisions](../results/oversized-clause-dev/evidence-verifier.json).

**Decision.** Keep top-one scoring in production and agreement as the conservative research baseline. The verifier reused cached DeBERTa scores and required no Groq calls. Full A/B/C remains paused. A stronger follow-up would train a text-based evidence scorer on the ContractNLI training split and compare it on development contracts, with contradiction recall and false overrides as guardrails.

**Text-based scorer complete (2026-11-10).** Fit a hypothesis-conditioned TF-IDF logistic scorer on 24,586 clause pairs from the 423 ContractNLI training contracts. The training and development sets shared no IDs or exact normalized contract text. At a fixed 0.50 cutoff on the saved development cases, the scorer got 573/1,037 correct versus 551/1,037 for agreement, fixed 40 errors versus 23, and introduced one new error versus six. The paired 95% contract-bootstrap interval for the accuracy gain was +0.58 to +3.86 percentage points. It caught 38/95 contradictions versus 39/95 for agreement, so it missed the contradiction guardrail. See the [comparison](../results/oversized-clause-dev/report.md#text-based-evidence-scorer) and [per-case decisions](../results/oversized-clause-dev/text-evidence-scorer.json). No Groq calls or DeBERTa prediction reruns were made.

**Cross-reference audit complete (2026-11-13).** On the same development cases, 47 of 164 rank-one cases with reference-like text pointed to at least one unique numbered heading in another clause. One lookup recovered five missed evidence cases, four missed by the top three. Looking up all direct matches recovered nine rank-one misses. All recoveries were Entailment. The audit measured raw evidence containment and used zero model or Groq calls. See the [audit report](../results/oversized-clause-dev/report.md#contract-cross-reference-audit).

**Hybrid retrieval comparison complete (2026-11-13).** BGE plus per-contract BM25 with reciprocal rank fusion was tested on all 1,037 development cases, with the same default parser and rank-one DeBERTa scoring and zero Groq calls. Evidence visible to DeBERTa rose from 222/614 to 312/614 at rank one and from 484/614 to 520/614 in the top five. Correct verdicts rose from 534/1,037 (51.49%) to 574/1,037 (55.35%), a gain of 3.86 percentage points with a paired 95% contract-bootstrap interval of +1.06 to +6.65 points. Contradictions caught rose from 34/95 to 42/95, while correct gold Not Mentioned verdicts fell from 221/423 to 208/423 and truncation increased from 195 to 250 cases. Carry hybrid retrieval forward as an offline candidate. Use the original BGE retrieval for the first multi-clause handoff run, then compare both retrievers with the same multi-clause scoring method. The live app continues to use BGE and the fixed confidence gate. See the [hybrid comparison](../results/oversized-clause-dev/report.md#hybrid-bge-and-bm25-retrieval) and [per-case results](../results/oversized-clause-dev/hybrid-retrieval.json).

**BM25 control and reranking complete (2026-11-13).** With rank-one DeBERTa fixed on all 1,037 development cases, BM25 alone got 613 correct (59.11%), plain Hybrid got 574 (55.35%), and reranking the Hybrid top five with frozen MS MARCO MiniLM got 604 (58.24%). BM25 got 237/423 gold Not Mentioned cases and 39/95 contradictions correct. Reranked Hybrid caught 49/95 contradictions and had visible evidence in rank one for 370/614 annotated cases versus 348/614 for BM25. Reranked Hybrid used 247 over-limit DeBERTa inputs versus 303 for BM25. Zero Groq calls were made. Carry BM25 and reranked Hybrid forward as candidates for the multi-clause comparison, retaining the BGE handoff run as the original control. See the [experiment report](../results/oversized-clause-dev/report.md#bm25-control-and-hybrid-reranking) and [per-case results](../results/oversized-clause-dev/retrieval-reranking.json).

## Project completion priorities

**Completion work started (2026-11-13).** The teammate's five-clause
result was verified against the supplied archive. It achieved 631/1,037
correct, 40/95 contradictions, and 203/423 gold Not Mentioned. The
[cached-score margin experiment](../results/clause-combiner/mention-margin.json)
reproduced every saved baseline verdict. Five contract-grouped training
folds selected a probability margin of 0.003. On development it reached
632 correct, 40 contradictions, and 205 Not Mentioned. The margin missed
the 220-case requirement and was rejected. The experiment used no
DeBERTa inference or Groq calls.

The app has an opt-in BM25 mode via `EDGELEGAL_RETRIEVAL_MODE=bm25`
in the backend process environment. The mode uses the saved experiment's
BM25 formula and document-order tie break. An escalation failure now
returns a retry message, and an unmatched excerpt is omitted from the
clickable citations. The BGE workflow remains the default pending
held-out evaluation.

The frontend production build passed with a bundled PDF worker. A
Chromium check on the bundled demo NDA verified upload, a BM25 and
DeBERTa verdict, clicking the source-page citation, and reopening the
saved report. An API smoke test separately verified a page-two citation
on a generated two-page NDA, rejection of unreadable files and missing
indexes, and a simulated provider failure that left history unchanged.
The first BM25 analysis in that test took 6.97 seconds including model
load. It was a single cold measurement. A fresh local clone with the
current app changes applied also passed `npm ci`, the production
build, and a clean backend dependency install. Its demo NDA produced an
Entailment verdict with a page-one citation and a saved report that
could be reopened. The API took 6.53 seconds for the first analysis,
including checkpoint load. The clone used the documented checkpoint
path and cached model assets.

Exact passage matching against the source PDF now supplies a highlight
when there is an unambiguous rectangle. A separate two-page PDF check
verified that a passage found only on page two corrects the page number
and returns the highlight coordinates.

The [GPU smoke run](https://www.kaggle.com/code/saimanideepkatta/edgelegal-document-nli-smoke)
verified the checkpoint and split hashes, updated both the DeBERTa
encoder and evidence head, and loaded a saved resume checkpoint on
a Tesla T4. The [full GPU run](https://www.kaggle.com/code/saimanideepkatta/edgelegal-document-nli-train)
started at about 8:25 pm IST and completed all three epochs on Kaggle.
Development accuracy was 83.32%, 85.92%, and 86.11% across the three
epochs. Epoch three had the highest macro F1 (0.8113) and got 71/95
Contradiction, 473/519 Entailment, and 349/423 Not Mentioned cases
correct. It passed all three development gates. Compared with the
five-clause logistic baseline, it fixed 308 errors and introduced 46,
for a gain of 25.27 percentage points (paired 95% contract-bootstrap
interval +21.70 to +28.93 points). The top evidence window contained
a complete annotated span in 568/614 cases. See the [training history](../results/document-nli/history.json)
and [paired comparison](../results/document-nli/comparison.json).

The document-model opt-in path passed an end-to-end browser check with
the trained checkpoint. The bundled NDA returned Entailment and cited
the confidentiality clause on page one. The citation opened the correct
PDF page from the review and from saved history. The first analysis took
12.78 seconds including checkpoint load. The app selects a clause by BM25
inside the model's highest-scoring evidence window for display only. A
follow-up API check confirmed that the wrapped clause now returns a PDF
highlight box. The same check covered corrupt PDFs, image-only uploads,
and missing indexes. A simulated missing provider returned 503 with retry
guidance and created no history entry. Repeating the review with local
routing produced one saved verdict. The Delaware governing-law hypothesis
returned Entailment with a highlighted citation on page two of the
three-page demo. A separate checkout with the current app changes and
locally supplied model weights passed the frontend production build,
Python dependency check, the demo API checks, and a Chromium walkthrough.
That walkthrough simulated a 503 in the browser, repeated the statement
check, navigated to the highlighted passage on page two, and verified
one saved result.

Two original ContractNLI development PDFs exposed a local tokenizer issue.
The older Windows tokenizer kept only two windows for contracts that
required five and eleven, respectively. The same two wrong verdicts
occurred on the original benchmark text with that tokenizer. The pinned
`transformers==5.20.2` and `tokenizers==0.23.3` restored full coverage
and the expected verdicts on both PDFs. Live document inference now
checks for omitted text before returning a verdict. With the pins, three
statement checks across the two PDFs produced the expected verdicts and
highlighted supporting text on the original pages. Those checks used
local routing to exercise document inference and citation display.

The [held-out runner](../backend/app/evaluate_held_out.py)
checks the development gates before scoring the test cohort. It freezes
the candidate's confidence threshold on development scores, reuses one
LLM response per prompt, and reports the fixed-budget routing contrast.
The metrics and promotion gates were checked on synthetic predictions.

**Document-only held-out evaluation (2026-11-14).** The frozen epoch
three checkpoint got 1,560/1,751 cases correct across 103 contracts
(89.09%, 95% contract-bootstrap interval 87.61–90.52%). Macro F1
was 0.8503, with 138/189 contradictions, 759/820 entailments, and
663/742 gold Not Mentioned cases correct. The run made zero Groq calls.
The highest-scoring evidence window contained at least one full annotated
span in 938 of 1,009 evidence-bearing cases. Among the 51 missed
contradictions, 43 had a full annotated span in that window. This measures
the evidence window used to select a citation. It does not measure
whether the shorter citation itself matches the annotation.
The separately frozen confidence threshold would route 1,394 of the
same cases to the LLM. That is a routing count before the matched
provider comparison. See [per-case predictions](../results/held-out/document_only.json)
and the [frozen manifest](../results/held-out/manifest.json).

**Matched provider comparison (paused at Groq quota).** All 1,751 cases and 1,698
unique LLM prompts are prepared under the frozen inputs. The live Groq run
uses `openai/gpt-oss-20b` and caches responses for resumption. The candidate
routes 1,394 cases, B routes 293, C routes 244, and A routes all 1,751.
The candidate got 354 of the 357 cases it would handle locally correct.
These counts measure decisions to escalate per case. The shared cache
reduces A from 1,751 cases to 1,698 unique requests and the candidate
from 1,394 cases to 1,354 unique requests. See the
[routing manifest](../results/held-out-routing/manifest.json) and
[response cache](../results/held-out-routing/responses.jsonl). The final
matched accuracy, confidence intervals, and promotion decision are pending.
On 14 November the provider returned 132 valid unique verdicts covering
147 cases before rejecting the next request at the daily quota. The cache records 199,650
reported tokens across successful responses. The attempt log also records
two transient bad requests and the quota rejection.
Groq publishes an 8,000-token per minute and 200,000-token per day free-plan
limit for this model. Tokenizing all frozen prompts and adding the observed
template overhead gives about 2.09 million input tokens. At the average
completion length from the first 41 responses, the full run would use
about 2.89 million tokens before provider-side caching, or roughly 15 daily
quota windows. Twenty-one estimated inputs exceed 8,000 tokens, with a
maximum of 8,183, so some requests may also hit the minute limit on their
own. The same output directory can be reused after quota resets with the
frozen inputs.

Resume from the repository root with the same provider and output directory.

```powershell
python -m backend.app.evaluate_held_out `
  --checkpoint backend/app/triage_model/checkpoints/current/best_model.pt `
  --candidate results/document-nli/best_document.pt `
  --development results/document-nli/dev_predictions.json `
  --provider-model openai/gpt-oss-20b `
  --request-interval 16 `
  --out results/held-out-routing
```

1. **Make PDF review reliable.** The live app rejects image-only, empty,
   and unreadable PDFs with a specific upload error. Analysis returns an
   error for older uploads with no indexed text. Next, verify upload,
   verdict, PDF citation navigation, and saved history on representative
   NDAs, including provider failures.
2. **Bring better retrieval into the app.** Evaluate reranking the BM25
   top five. Choose a candidate using overall accuracy, contradiction
   recall, and gold Not Mentioned recall. Integrate the candidate and
   check source pages and response time on real uploads.
3. **Improve decisions and escalation.** The
   [multi-clause classifier handoff](#implementation-handoff-multi-clause-contract-classifier)
   starts with BGE to isolate the effect of combining clause scores.
   That work can run alongside app work. Compare routing signals at the
   same LLM call budget and inspect confidently wrong verdicts before
   changing the live gate.
4. **Verify the finished system.** Check that a fresh clone can run the
   demo with the documented dependencies, checkpoint, and provider setup.
   Freeze the research candidate before the held-out comparison.

The [held-out protocol](EdgeLegal_Project_Guide.md#64-proposed-held-out-protocol-2026-11-10) defines the 103-contract primary cohort, identical LLM prompts, a matched call budget, and criteria for preserving accuracy and contradiction recall. The 20 explored test contracts and the earlier full-test retrieval inspection are documented in the protocol.

Update this page whenever an experiment completes or a decision changes. Link the artifacts and distinguish a planned experiment from a shipped change. The older implementation summary, architecture sketches, and Review 3 notes are historical snapshots.

## Reference lookup and agentic RAG

The [shared review code](../backend/app/agent/reference_review.py) starts
from BM25 results. The model can follow a numbered reference, read the
neighboring clauses, search again with its own terms, or finish. The
experiment caps each case at 6,000 UTF-8 bytes of excerpts, counting
repeated sends, and up to three calls. The fixed controls use one call
with top-five retrieval or top-five retrieval with a direct reference
lookup prioritized. Quoted citations must occur verbatim in a supplied
clause. Citation overlap with annotations is a proxy for support.

The [retrieval audit](../results/reference-rag-dev/retrieval.json) ran on
all 1,037 development cases with no LLM calls. Among 614 cases with
evidence annotations, top five retrieved at least one complete span in
548 cases, and fixed reference lookup did so in 546. Both found every
span in 492 cases. Only 41 cases had a resolvable reference in the
top result. The fixed rule displaced the only matching evidence in two
cases and recovered none under these settings.

The [pilot runner](../backend/app/evaluate_agentic_rag.py) compares the
three RAG variants on a small, label-stratified sample with a distinct
contract per case. It also reports the frozen document model on the same
pairs. All Groq requests in this pilot use public ContractNLI examples.
The pilot checks behavior and feasibility. A larger frozen comparison
and human citation review are needed for a paper claim.

Groq's daily quota stopped both the initial run and a cached retry.
On the nine completed pairs out of eleven planned, the [pilot results](../results/reference-rag-dev/live.json)
showed 4/9 correct for top five, 5/9 for fixed reference lookup, 5/9 for
the agent, and 9/9 for document-level DeBERTa. The agent matched 1/3
contradictions versus 3/3 for fixed lookup. It sent 8,502 excerpt bytes
versus 37,191 for fixed lookup, with zero requests for additional evidence
on those nine real cases. The lower transmission in this sample reflects
starting from a single passage.

A [live tool smoke test](../results/reference-rag-dev/live_tool_smoke.json)
used a synthetic NDA exception. Groq requested a new search, retrieved
the exception, and cited both the main rule and the exception in an
Entailment verdict. A scripted API check verified a page-two citation
and a saved report. The frontend production build passed.

To reproduce from the repository root, run
`python -m backend.app.evaluate_agentic_rag` for the offline audit or
`python -m backend.app.evaluate_agentic_rag --live` for the Groq pilot.
The pilot caches successful responses and resumes with the same directory.
Each arm has the same maximum excerpt and call budgets. The fixed arms
send several passages in one call. The agent starts with one passage
and spends additional calls and text only when it requests a lookup.

The app experiment is enabled by setting `EDGELEGAL_AGENTIC_RAG=1` on
the backend. In this mode review uses Groq directly for the agent's
tool choices and verdict. The excerpt budget measures contract text
shared with the provider. The hypothesis and prompt instructions also
go to the provider. Use public contracts for the demo. This setting
selects an experimental route for all reviews in that backend process.
The existing production route remains the default while the comparison
is exploratory.

**Hard-case audit.** The [per-case audit](../results/reference-rag-dev/hard_audit.json)
checks complete annotated spans missing from the starting passage. Under
the same excerpt budget, 91 cases could recover a span through a numbered
reference or neighboring clause and another 122 through lower-ranked BM25
results. The groups include 36 contradictions in total. Direct numbered
references recovered a missing span in just six cases, all Entailment.
Whole-contract DeBERTa missed 30 of the 213 lookup candidates. These
counts measure recoverable evidence. They do not establish that every
missing annotation is required to decide the case.

The audit selects 14 distinct contracts, eight lookup cases and six
controls. The structural group includes two direct-reference examples.
In the matched comparison, the fixed policy and agent both start with
the same clause and can use up to three calls and 6,000 excerpt bytes.
The fixed policy tries references, neighboring clauses, and the original
BM25 query in that order as space allows. The agent can choose the tool
and write its own search query. Ordinary top-five RAG is the one-call
control. Scripted checks verified the starting clauses and budgets on all
14 cases. Run `python -m backend.app.evaluate_agentic_rag --hard` for the
offline audit and add `--live` to resume the public-data Groq comparison.
Groq's daily quota interrupted the initial run before the first matched
case completed. A resumed run completed [all 14 cases](../results/reference-rag-dev/hard_live.json).

| Method | Correct / 14 | Contradictions / 6 | Unresolved | Logical calls | Excerpt bytes |
|---|---:|---:|---:|---:|---:|
| Document-level DeBERTa | 12 | 4 | 0 | 0 | 0 |
| Top-five RAG | 9 | 4 | 3 | 14 | 61,390 |
| Matched fixed lookup | 7 | 3 | 2 | 34 | 70,349 |
| Agentic lookup | 6 | 2 | 6 | 14 | 15,523 |

None of the RAG methods corrected either DeBERTa error. The agent made no
follow-up requests and scored 0/8 on cases selected for missing evidence
and 6/6 on controls. Its lower disclosure reflects the smaller starting
context. Top-five and fixed lookup returned quotes overlapping annotated
evidence in eight and seven cases, respectively. The agent did so in four.
Spot checks confirmed supporting quotes on the nontechnical-information
contradictions and on the compelled-disclosure notice. An exact quote can
still be irrelevant to the verdict. These are exploratory development
results. Keep the agent opt-in and use DeBERTa as the accuracy reference.
The resumed runner handles Groq JSON-validation failures as unresolved
responses and preserves the prompt.
The pilot now reads Groq's remaining-token and remaining-request headers,
waits when it estimates the next call exceeds the available budget, and
saves Groq's Retry-After deadline for subsequent launches. Daily token
headroom is not provided by those response headers. The default runner
uses one key. For verified organization assignments, set
`EDGELEGAL_GROQ_ORGANIZATIONS` to a comma-separated list of labels in
distinct key order. For example, `alpha,alpha,beta` groups the first two
keys together and uses the third key for a separate quota. The runner
uses one key per group and persists cooldowns per group. Keep a group's
label stable across restarts. The same model, prompts and cache are used
across groups. The model-list API authenticated all 14 configured keys
and did not report their organizations. Keys 9 and 13 accepted a small
request during a later check. That does not establish separate quotas.
The exact grouping remains unverified, and the pilot has used one key at
a time.

**Offline fixed-policy replay.** The audit now replays the fixed policy
on all 1,037 cases with zero Groq calls. It counts passages that would
actually be sent across the simulated calls, including repeated text
in the byte budget. Across 614 annotated cases, complete evidence-span
coverage rose from 333 to 451 cases with at least one span. The policy
added evidence in 141 cases, including 22 where DeBERTa gave the wrong
verdict. Among 36 contradiction cases selected for having recoverable
evidence, coverage rose from 2 to 32 cases. This is retrieval coverage.
Verdict accuracy and whether the agent improves on this control require
the live comparison. Across all cases the replay used 2,463 simulated
calls and 4,968,117 excerpt bytes. All cases stayed within the caps.

**RAG excerpt-budget comparison.** The [offline replay](../results/reference-rag-dev/context_budget.json)
compares the saved BM25, BGE, hybrid, and MiniLM-reranked hybrid top-five
rankings on all 1,037 development cases. Each method packs whole clauses
in rank order under the same UTF-8 byte cap, skipping clauses that do
not fit. At 2,000 bytes, reranked hybrid retrieved a complete evidence
span in 305/614 annotated cases versus 288/614 for BM25. On contradictions,
the counts were 43/95 versus 32/95. Both used about 1.59 million excerpt
bytes in total. At 6,000 bytes, BM25 retrieved evidence in 474/614
versus 467/614 for reranked hybrid, and both reached 70/95 contradictions.
These are evidence-coverage results from saved rankings using the original
parser. The replay made zero Groq calls and does not establish verdict
accuracy. The 2,000-byte result makes reranked hybrid a candidate for
the smaller-context RAG comparison.

Reproduce with `python -m backend.app.evaluate_rag_context_budget`.

## Document model training and verification

**Evidence-loss ablation (14 November, stopped).** Submitted a separate private
Kaggle GPU run
using the archived trainer and the same initial checkpoint, split hashes,
seed, windows, and three-epoch budget. The direct evidence loss weight is
zero. The evidence head still weights the windows and can learn indirectly
from the verdict loss. This tests the value of annotated evidence supervision.
The [paired evaluator](../backend/app/evaluate_document_development.py)
checks the run settings and compares the two arms on all 1,037 development
pairs. The published baseline and required-lookup RAG test follow in order.
Kaggle reported the job queued when the user requested a stop. The
separate notebook was removed from Kaggle while queued. The
[archived launcher](../kaggle_training/document_nli_no_evidence_kaggle.py)
remains in the repository. The comparison harness passed a
self-comparison check. No ablation results were produced. The two
following experiments are paused.

**Next two experiments.** For the published baseline use Stanford's
[Span NLI BERT implementation](https://github.com/stanfordnlp/contract-nli-bert)
at commit `058c56fd62d56897bb4fcfbf1be71b17aee3a79c`. Its documented
workflow trains from the upstream config. If no official weights are
available, train the baseline on a GPU and record it as a reproduction.
Compare against the same 103-contract evaluation cohort. Then run the
required-lookup RAG control against ordinary RAG at an equal excerpt
budget, counting repeated transmission, verdicts, and contradiction
recall. Neither stage has been run.

**Model and data.** The full Kaggle run fine-tuned one document-level
DeBERTa-v3-base model from EdgeLegal's existing fine-tuned `best_model.pt`.
The backbone is `cross-encoder/nli-deberta-v3-base`. It used the public
ContractNLI training split (423 NDAs and 7,191 contract–statement pairs).
The development split (61 NDAs and 1,037 pairs) selected the best epoch
by macro F1, with contradiction recall as the tie-breaker. A separate GPU
job evaluated the selected weights on 103 contracts and 1,751 pairs from
the official test split. The other 20 contracts had been used in an
earlier diagnostic. No test pairs were used to update weights in this run.

**Training method.** Each example paired the statement with overlapping
sections of the contract. The 512-token input budget included the statement
and special tokens, with 96 contract tokens of overlap. The model scored
every section with a new evidence head, gave higher-scored sections more
weight, and combined their representations for one of three verdicts.
Training updated the encoder, the verdict head, and the evidence head
together. It used AdamW at a learning rate of `2e-5`, a seed of 42, one
contract–statement pair per optimizer step, and up to two windows per
encoder batch. The objective combined verdict cross-entropy with an
evidence-window loss weighted at `0.5`. Annotated evidence provided
training targets. Evaluation predicted from the text and statement alone.

**Runs.** A small smoke run exercised two training examples and three
development examples, checked that both the encoder and evidence head
updated, and loaded a resume checkpoint. One full run completed three
epochs on a Tesla T4 (14.6 GiB) in about 8 hours 26 minutes of total epoch
time. Development accuracy was 83.32%, 85.92%, and 86.11%. Epoch three was
selected. The log and per-case files reproduce 893/1,037 development and
1,560/1,751 held-out correct verdicts. BGE, BM25, and the Groq model were
used as existing components or comparison methods during this work.

| Evidence | Saved files or Kaggle run |
|---|---|
| GPU smoke test and resume | [Kaggle run](https://www.kaggle.com/code/saimanideepkatta/edgelegal-document-nli-smoke), [raw log](../results/edgelegal-document-nli-smoke.log) |
| Three-epoch GPU training | [Kaggle run](https://www.kaggle.com/code/saimanideepkatta/edgelegal-document-nli-train), [raw log](../results/edgelegal-document-nli-train.log), [epoch history](../results/document-nli/history.json) |
| Exact trainer and launch configuration | [Trainer](../backend/app/triage_model/train_document.py), [archived Kaggle launcher](../kaggle_training/document_nli_train_kaggle.py), [training manifest](../results/document-nli/manifest.json) |
| Selected model and development comparison | [Weights](../results/document-nli/best_document.pt), [development predictions](../results/document-nli/dev_predictions.json), [paired baseline comparison](../results/document-nli/comparison.json) |
| Held-out evaluation | [Kaggle run](https://www.kaggle.com/code/saimanideepkatta/edgelegal-document-nli-held-out), [raw log](../results/edgelegal-document-nli-held-out.log), [archived launcher](../kaggle_training/document_nli_held_out_kaggle.py), [predictions](../results/held-out/document_only.json), [manifest](../results/held-out/manifest.json) |
| Cached five-clause experiment and partial Groq comparison | [Mention-margin results](../results/clause-combiner/mention-margin.json), [Groq verdict cache](../results/held-out-routing/responses.jsonl), [request attempt log](../results/held-out-routing/attempts.jsonl) |
| PDF app demo | [Saved verdict and API events](../results/document-nli/app_demo_verification.json) |

The local weights file is 737,791,763 bytes and its SHA-256 is
`1fa9dc54a46cb58a1475a604e9975201eb50680abcbb8f63ca13d155ad4c5b0c`,
which matches the held-out manifest. The original input checkpoint,
trainer source, and train, development, and test split hashes were also
verified. The three Kaggle jobs reported complete through the account's
Kaggle CLI. Kaggle notebooks are private. The weights and dataset files
are excluded from Git, so a collaborator needs the corresponding Kaggle
access or a copy of those inputs. The local verification recounted
predictions and matched their labels to the dataset. A new GPU run would
independently reproduce inference from the checkpoint.

## Implementation handoff: multi-clause contract classifier

This section records the original assignment. The completed five-clause
result and mention-margin follow-up are under project completion priorities.

**Assignment.** Build and evaluate an offline classifier that turns up to
five DeBERTa clause scores into one verdict for the whole contract. The
experiment should tell us whether a learned decision rule improves accuracy
and how much of that gain comes from additional clauses. This experiment has
not been implemented. Use the existing DeBERTa checkpoint as a frozen feature
extractor. The inputs, training, and evaluation are all local.

**Why this is the next task.** The BGE rank-one classifier scores
534/1,037 (51.49%). The earlier text filter reached 573/1,037 (55.26%)
and changed 46 verdicts. The current rank-one retrieval references are
BM25 at 613/1,037 and reranked Hybrid at 604/1,037. The learned classifier
will test how much additional clauses contribute when retrieval is fixed.

### 1. Set up and verify inputs

- Work from the `EdgeLegal_CodeBase` root. Use the existing Python 3.11
  environment if it works, or create one and install
  `backend/requirements.txt`. Record Python, PyTorch, Transformers,
  Chroma, sentence-transformers, and scikit-learn versions and the device used.
- Verify `backend/data/contractnli/train.json` (423 contracts) and
  `dev.json` (61 contracts). If absent, run
  `python backend/app/data_setup.py` from the repo root. Each contract has
  the same 17 hypotheses. Verify disjoint contract IDs and check for exact
  normalized text duplicates across train and dev. Keep test data out of
  this experiment.
- Verify `backend/app/triage_model/checkpoints/current/best_model.pt` is
  the team's trained checkpoint, or supply its equivalent path. Load it
  explicitly and record its SHA-256 hash. GitHub's initial snapshot does
  not include the local dataset or checkpoint. Ask the project owner for
  the checkpoint if the shared folders lack it. A pretrained or stub
  model does not reproduce the saved rank-one result.
- Start from the [top-three evaluator](../backend/app/evaluate_top_three.py)
  for retrieval and batching, [DeBERTa model code](../backend/app/triage_model/model.py)
  for input formatting and output label IDs, and the [visibility evaluator](../backend/app/evaluate_evidence_visibility.py)
  for measuring evidence after truncation. The [saved comparison report](../results/oversized-clause-dev/report.md)
  and the linked JSON files are the reference results.

### 2. Generate a resumable clause-score cache

1. Use the default parser, the same BGE embeddings, and the same Chroma
   cosine-distance ranking as the existing offline top-three experiment.
   Change only candidate depth to five. Use up to five raw ranked clauses
   before the live 15% distance filter, as the offline top-three evaluator
   does. Rank one must match the saved baseline on development contracts.
2. Score each retrieved clause paired with its hypothesis. Use the same
   512-token pair limit, evaluation mode, and disabled gradients. Cache all
   three softmax scores in the checkpoint's label order. The existing
   `predict()` and batch scorer save the winning score only, so expose or
   save the full score vector from the logits. Verify that the vector's
   argmax reproduces the existing label mapping and prediction.
3. Save one record per split, contract ID, and hypothesis ID. Include the
   gold contract label, then each clause's rank, ID, cosine distance, text
   or source pointer, three scores, untruncated token count, and truncation
   flag. Save annotated-span visibility separately for evaluation. Include
   a run manifest with the checkpoint hash, code revision, data hashes,
   retriever settings, and package versions. Write a completed contract
   atomically and resume only if the manifest matches.
4. First run a smoke test on several development contracts. Check that
   rank-one clause IDs, text, and predicted labels match the saved
   baseline. Exercise a contract with fewer than five chunks, verify score
   vectors sum to one, and time a representative batch. Investigate any
   rank-one mismatch before the full run. Expect 7,191 training and 1,037
   development records, with at most 41,140 clause scores before reuse.
   Once cached, later training runs can read the cache directly.

### 3. Train the two comparison models

- Compare the frozen rank-one DeBERTa prediction with a learned one-clause
  model and a learned up-to-five-clause model. For each learned version,
  concatenate ranked slots with three scores, one retrieval distance, and
  a presence indicator per slot. Zero-fill missing slots and set their
  presence indicator to zero.
- Fit the same scikit-learn pipeline for both versions on training rows
  only. Start with `StandardScaler` followed by `LogisticRegression`
  with `C=1.0`, `solver="lbfgs"`, `max_iter=1000`, and no class
  weights. The target is the contract-level label. Gold evidence, document
  IDs, and split names must stay out of the features. Both models use the
  same feature definition per rank.
- The frozen checkpoint was fine-tuned on ContractNLI training contracts.
  The second-stage model therefore learns from first-stage predictions on
  contracts the checkpoint has seen. Disclose this as a limitation, and
  compare only the separate development predictions when judging gains.

### 4. Evaluate and hand back the experiment

- On all 1,037 development pairs, report correct counts, accuracy, macro
  F1, and recall for each class. Compare the five-clause model with the
  one-clause model to measure what additional clauses contribute. Include
  the 534/1,037 rank-one result and the separate 573/1,037 text-scorer
  reference. Also list the newer rank-one retrieval references, BM25 at
  613/1,037 and reranked Hybrid at 604/1,037, as context for the later
  retrieval comparison.
- Report the number of cases with at least one complete annotated span
  visible at depths 1, 3, and 5 out of the 614 annotated development pairs.
  Report the 423 gold Not Mentioned pairs through verdict metrics because
  they lack a positive annotated span. Use paired contract-level bootstrap
  intervals for accuracy differences. For the first development decision,
  look for accuracy above 573/1,037 with at least 39/95 contradictions and
  220/423 gold Not Mentioned cases correct. These are the original BGE
  handoff guardrails and precede the later retrieval results. Record
  trade-offs if the model misses one.
- Hand back the runnable evaluator, the manifest, per-case verdicts, the
  metric table, and a short breakdown of where the extra clauses helped
  or hurt. Update this file with results and the next decision. Diagnose
  whether remaining errors come from missed evidence, visible evidence
  with poor clause scores, or a poor final combination. The existing
  [held-out protocol](EdgeLegal_Project_Guide.md#64-proposed-held-out-protocol-2026-11-10)
  applies after a candidate is chosen on development data.

### Working paper methods, result tables and limitations

Working draft. Its proposed paper and open evaluations must not be treated as a finished submission.

Original source: [paper_draft.md](../researchpaper_claude/paper_draft.md)

# EdgeLegal: Confidence-Routed Legal Contradiction Detection — Paper Draft

**Working status (22 November 2026).** The original title and routing question below describe the initial study. The proposed submission focus is *From Verdict to Citation: Evidence Loss in Local NDA Review*. The document-only result, contradiction audit and development citation replay are complete. The equal-length citation comparison, independent support review and matched hosted routing evaluation remain open. [Literature and scope decision](../researchpaper_claude/literature_review.md) · [Research handoff](EdgeLegal_Progress.md)

---

## Working title

"Can a Fine-Tuned Legal NLI Classifier Be Trusted to Gate LLM Escalation?
A Calibration-Checked Confidence-Routing Study on ContractNLI"

(Alt, shorter: "Confidence-Gated Triage for Legal Contradiction Detection:
An Honest Calibration Check")

---

## Abstract (development results)

Confidence-based routing can reduce the number of calls to a large language
model (LLM), but it depends on the reliability of the smaller model's
predictions. We study a fine-tuned DeBERTa classifier for document-level
natural language inference on ContractNLI. On 1,037 development cases,
rank-one retrieval yielded 51.5% accuracy. Supplying annotated evidence
corrected 278 of the 301 rank-one errors on Entailment and Contradiction.
Retrieving up to three clauses increased the number of cases with a
complete visible evidence span from 222 to 391 of 614, while a
confidence-based override raised accuracy to 53.7% and reduced recall on
genuine Not Mentioned cases. With the parser and rank-one classifier fixed,
BM25 reached 59.11% accuracy and caught 39 of 95 contradictions. Reranking
Hybrid retrieval with MiniLM reached 58.24% accuracy and caught 49
contradictions. Fine-tuning DeBERTa on overlapping document windows
raised accuracy to 86.11% on development. The frozen checkpoint reached
89.09% on 103 held-out contracts without LLM calls. In a separate
three-contract routing pilot, the
fine-tuned gate would have skipped 42 of 51 LLM calls and made 24 errors
among those 42 accepted predictions. These development findings show how
evidence selection and overconfident predictions can undermine routing.
The full held-out accuracy and call-rate comparison is pending.

---

## 1. Introduction

Legal contract review — checking whether clauses are consistent,
contradictory, or silent relative to a standard obligation — is manual,
slow, and expensive. LLM-based retrieval-augmented generation (RAG)
systems can automate this, but every clause comparison requires a full LLM
inference call, which compounds in cost and latency on long contracts or
when checking many clauses against many standard obligations — especially
in privacy-preserving deployments constrained to local (non-cloud) LLMs.

Small NLI classifiers (fine-tuned Transformers such as DeBERTa or
LegalBERT) can predict Entailment/Contradiction/NotMentioned relationships
between a clause and a hypothesis far faster and cheaper than an LLM, but
cannot generate human-readable legal reasoning, and their predictions are
not inherently trustworthy without validation.

**Research question**: Can a fine-tuned legal NLI classifier act as a
confidence-gated triage layer in front of an LLM-based reasoning pipeline —
accepting its own predictions when confident and escalating only uncertain
cases — while preserving accuracy, reducing LLM calls, and remaining
well-calibrated enough that its confidence can actually be trusted for that
routing decision?

This is not a claim of a new model or algorithm. The contribution is the
system-level question and an honest answer to it, including whether the
classifier's confidence is trustworthy enough to route on — not just
whether it is accurate on average. If the triage layer does not reduce LLM
calls without hurting accuracy, or if its confidence turns out not to be
trustworthy, that is still a valid, honestly reportable finding.

---

## 2. Related Work

SENTLI evaluates aggregation of sentence-level inference scores on ContractNLI. DocInfer learns to select evidence from a document graph and reports both verdict and evidence metrics. PAKTON evaluates agentic contract review on the official ContractNLI split. LegalBench-RAG targets precise snippets, and An et al. study local multi-agent retrieval for clause-level risk on synthetic manufacturing contracts. These precedents motivate a narrower comparison in EdgeLegal. Holding the document verdict fixed, we measure how much annotated evidence survives selection of the clause returned to a reviewer. [SENTLI](https://aclanthology.org/2022.findings-emnlp.28/) · [DocInfer](https://aclanthology.org/2022.emnlp-main.51/) · [PAKTON, Appendix G](https://aclanthology.org/2025.emnlp-main.403.pdf) · [LegalBench-RAG](https://arxiv.org/abs/2408.10343) · [Local multi-agent contract review](https://doi.org/10.1145/3800227.3800266)

Koreeda and Manning define ContractNLI as a document-level inference task
and introduce a baseline that predicts verdicts and identifies evidence
spans. Vaddi evaluates prompted small language models using lexical and
dense retrieval on several legal tasks, including ContractNLI. Buchmann,
Liu, and Gurevych also use ContractNLI in their long-document benchmark
and evaluate whether evidence quality can support selective prediction.
Together, these studies motivate measuring evidence and answer quality
separately. [ContractNLI](https://aclanthology.org/2021.findings-emnlp.164/) ·
[Small models for legal documents](https://arxiv.org/abs/2603.25944) ·
[Attribute or Abstain](https://aclanthology.org/2024.emnlp-main.463/)

FrugalGPT learns cascades across LLMs to balance quality and inference
cost. Guo et al. study whether predicted confidence matches observed
correctness and establish a reference for expected calibration error.
In the legal domain, LegalWiz uses an NLI classifier to mine
contradictions in synthetic documents. Its mining agent escalates
predicted contradictions or low-confidence pairs to GPT-4o. CoAL-RAG
uses retrieval consistency to choose a search strategy.
[FrugalGPT](https://arxiv.org/abs/2305.05176) ·
[Calibration of modern neural networks](https://proceedings.mlr.press/v70/guo17a.html) ·
[LegalWiz, §3.2](https://arxiv.org/html/2510.03418v2#S3.SS2) ·
[CoAL-RAG](https://arxiv.org/abs/2608.17536)

Our study measures how evidence retrieval and token truncation affect
a fixed DeBERTa classifier's document-level verdicts and confidence.
The paired development comparisons track whether annotated spans reach
the classifier and how often supplying annotated evidence changes wrong
verdicts. The planned held-out evaluation measures the accuracy and
call-rate trade-off when an LLM handles escalated cases. The
[literature review](../researchpaper_claude/literature_review.md) records the scope of the
comparison and remaining source checks.

---

## 3. System Architecture

Pipeline: PDF -> clause segmentation (structure-aware, not naive
block-chunking) -> embedding (BAAI/bge-small-en) -> semantic retrieval with
an adaptive gap filter (keep rank-1, drop any candidate with a >15%
relative distance jump from it) -> confidence-routed agent:

```
retrieve -> triage -> confidence_check --accept----> accept    -> END
                                        \--escalate--> call_llm -> END
```

The triage classifier is a pairwise (premise, hypothesis) NLI model
(`cross-encoder/nli-deberta-v3-base`, fine-tuned on ContractNLI's train
split), run once against the single highest-ranked retrieved clause. If its
confidence is at or above a frozen threshold (tau = 0.95, selected on the
validation split only, never touched against test), its label is accepted
directly with no LLM call. Below threshold, all gap-filtered candidate
clauses are sent to the LLM for reasoning and a final label. Implemented as
a LangGraph state machine (`agent/graph.py`), used identically by the
research evaluation harness and the live demo application (see
implementation note below).

The app and the standard runner share the routing graph, retrieval, and
triage code. The app extracts text from uploaded PDFs and escalates through
Groq. The benchmark indexes ContractNLI's supplied text. The offline
development diagnostics evaluate the classifier and retrieved evidence
without invoking the LLM.

---

## 4. Experimental Design

**Data and evaluation unit.** ContractNLI contains 607 NDAs and 17 fixed
hypotheses. Its train, development, and test splits contain 423, 61, and
123 contracts. The decision unit is a contract–hypothesis pair with a
document-level label of Entailment, Contradiction, or Not Mentioned. The
development comparisons use all 1,037 pairs. Evidence evaluation uses the
614 pairs with annotated spans. Not Mentioned has no positive span.

**Classifier and evidence comparisons.** The prepared-input evaluator
supplies annotated spans for Entailment and Contradiction and document text
for Not Mentioned. The retrieval baseline supplies the top clause to the
same checkpoint. An evidence span is visible if the tokens overlapping at
least one complete annotated span remain after the 512-token pair limit.
We rerun wrong Entailment and Contradiction cases with the annotated spans
to test how often providing that evidence changes the answer. That rerun
is an error analysis, not a score on all 1,037 cases.

**Parser and scoring variants.** We compare the default parser with an
opt-in split for clauses over 2,000 characters, holding the retriever and
checkpoint fixed. The top-three comparison uses the default parser and
preserves the saved top-one prediction. Its primary rescue rule can replace
a rank-one Not Mentioned verdict if an alternate gives a positive verdict
at confidence ≥0.95 and qualifying alternatives do not disagree. We
compare that rule with agreement between both alternates, the existing
15% retrieval-distance band, a logistic verifier evaluated in five
contract-grouped development folds, and a hypothesis-conditioned TF-IDF
evidence scorer trained on the 423 training contracts. The scorer uses
visible clause text and a fixed 0.50 cutoff to filter eligible overrides.

**Retrieval variants.** We compare the default BGE embeddings with Chroma
cosine ranking, per-contract BM25 with case-folded word tokens
(`k1=1.2`, `b=0.75`), and equal-weight reciprocal rank fusion
(`k=60`). A fourth arm uses the frozen MS MARCO MiniLM-L-6-v2
cross-encoder to reorder Hybrid's five candidates under a 512-token limit.
All four arms score the first clause with the same DeBERTa checkpoint
and use the default parser. We also audit exact numbered references in
the initial BGE result by looking up unique headings within the same
contract. That audit measures raw evidence containment.

**Routing comparison.** A sends all cases to the LLM. B routes through the
off-the-shelf DeBERTa NLI checkpoint, and C through the ContractNLI-tuned
checkpoint. Both gates use the existing 0.95 threshold. The November pilot
uses the same retrieved text and LLM prompt in all three configurations,
with no classifier hint, and reuses identical responses. It reports
logical calls per configuration. The standard runner currently supplies a
preliminary classifier verdict for B/C escalations. For the final matched
comparison, use identical prompts across arms and count failed requests
and retries separately. Report accuracy, per-class recall, LLM call rate,
and measured latency where available. Use paired uncertainty estimates
that keep all hypotheses from each contract together.

The [proposed held-out protocol](EdgeLegal_Project_Guide.md#64-proposed-held-out-protocol-2026-11-10)
defines a primary cohort of 103 test contracts after excluding the 20
previously explored in the classifier diagnostic. It also specifies a
matched-call-budget comparison and decision criteria to lock before
scoring. The earlier retrieval-only inspection of the official test split
will be disclosed.

## 5. Results

### 5.1 Prepared inputs, retrieval, and evidence visibility

The prepared-input development evaluation reached 97.0% accuracy, 0.939
macro F1, and 0.029 expected calibration error (ECE). Rank-one retrieval
on the same development set yielded 51.5% accuracy. The prepared and
retrieved premises differ, so the 97.0% result does not establish system
accuracy. The 20-contract exploratory test sample is separate from the
paired development comparison. It yielded 53.2% classifier accuracy and
0.440 ECE. At 0.95, the gate accepted 303 of 340 predictions, of which
136 were wrong. Escalation was stubbed in this diagnostic.

| Paired development measure | Default parser | Oversized-clause split |
|---|---:|---:|
| Correct rank-one verdicts | 534/1,037 (51.5%) | 571/1,037 (55.1%) |
| Top clause contains an annotated span | 256/614 | 218/614 |
| Complete annotated span visible after tokenization | 222/614 | 218/614 |
| Inputs exceeding 512 tokens | 195/1,037 | 1/1,037 |
| Wrong Entailment/Contradiction verdicts corrected by annotated inputs | 278/301 | 208/228 |

The default parser produced 34 apparent evidence hits that lost at least
part of the span during tokenization. Giving the classifier annotated text
also corrected 45 of 55 baseline errors where a complete span was already
visible. The error analysis therefore motivates examining both evidence
selection and the rest of the context the classifier receives. The split
parser improved accuracy and reduced truncation, but missed the
predeclared top-one evidence-hit criterion and remains opt-in.
[Parser comparison](../results/oversized-clause-dev/report.md) ·
[Evidence visibility data](../results/oversized-clause-dev/evidence-visibility.json)

### 5.2 Additional clauses and override rules

Top three increased visible evidence coverage from 222 to 391 of 614 cases.
The primary rescue rule fixed 96 errors and introduced 73, all on cases
labeled Not Mentioned. The net gain was 2.22 percentage points, with a
paired 95% contract-bootstrap interval of −0.87 to +5.30 points.

| Default-parser decision rule | Correct / 1,037 | Contradictions caught / 95 | Gold Not Mentioned caught / 423 | New errors vs. rank one |
|---|---:|---:|---:|---:|
| Rank one | 534 | 34 | 221 | 0 |
| Top-three rescue at 0.95 | 557 | 47 | 148 | 73 |
| Both alternates agree | 551 | 39 | 215 | 6 |
| Retrieval-distance filter | 555 | 44 | 173 | 48 |
| Logistic verifier | 553 | 36 | 215 | 6 |
| Train-only text evidence scorer | 573 | 38 | 220 | 1 |

The text scorer used 24,586 training clause pairs, with 4,553 visible
evidence positives. It added 22 correct verdicts over agreement and
introduced five fewer errors. The paired 95% contract-bootstrap interval
for the accuracy difference was +0.58 to +3.86 percentage points. It
caught one fewer contradiction than agreement and missed that development
guardrail. The parser comparison and the top-three variants are separate
experiments. No result in this table combines oversized-clause splitting
with a top-three rule. [Cached top-three cases](../results/oversized-clause-dev/top-three.json)
· [Text scorer decisions](../results/oversized-clause-dev/text-evidence-scorer.json)

### 5.3 Retrieval comparison and cross-reference audit

| Search method | Visible evidence at rank one / 614 | Visible evidence in top five / 614 | Correct / 1,037 | Contradictions caught / 95 | Gold Not Mentioned caught / 423 |
|---|---:|---:|---:|---:|---:|
| BGE | 222 | 484 | 534 (51.49%) | 34 | 221 |
| BM25 | 348 | 521 | 613 (59.11%) | 39 | 237 |
| BGE + BM25 | 312 | 520 | 574 (55.35%) | 42 | 208 |
| BGE + BM25 reranked with MiniLM | 370 | 520 | 604 (58.24%) | 49 | 213 |

Relative to BGE, BM25 gained 7.62 percentage points of accuracy (paired
95% contract-bootstrap interval +3.95 to +11.38 points). Reranking
improved plain Hybrid by 2.89 points (+0.77 to +5.11). Reranked Hybrid's
accuracy was 0.87 points below BM25 (−3.86 to +2.12), while its
contradiction recall was 10 cases higher. BM25 also retrieved 303
rank-one inputs over the DeBERTa token limit, compared with 247 for
reranked Hybrid and 195 for BGE.
[Retrieval comparison](../results/oversized-clause-dev/report.md#bm25-control-and-hybrid-reranking)

The reference audit found a unique target in another clause for 47 of
164 cases with a numbered reference-like phrase in the first BGE result.
Following the first resolvable reference recovered evidence in five cases
missed at rank one, including four missed by the top three. Checking all
direct references recovered nine rank-one misses. All recoveries were
Entailment cases. Verdict changes and token visibility were outside the
scope of this audit.
[Cross-reference audit](../results/oversized-clause-dev/report.md#contract-cross-reference-audit)

### 5.4 Document-level DeBERTa

The document model uses overlapping token windows, an evidence head
supervised by annotated spans, and pooled window representations for a
contract-level verdict. Its epoch-three checkpoint was selected by
development macro F1. The model received only contract text and a
hypothesis at inference.

| Split | Correct | Accuracy | Macro F1 | Contradiction | Entailment | Not Mentioned |
|---|---:|---:|---:|---:|---:|---:|
| Development | 893/1,037 | 86.11% | 0.8113 | 71/95 | 473/519 | 349/423 |
| Primary held-out | 1,560/1,751 | 89.09% | 0.8503 | 138/189 | 759/820 | 663/742 |

On development, the gain over the five-clause logistic combiner was
25.27 percentage points with a paired contract-bootstrap 95% interval of
+21.70 to +28.93 points. On the 103-contract primary held-out cohort, the
accuracy interval was 87.61–90.52% and there were zero LLM calls.
The model missed 51 contradictions and falsely reported a mention on
79 cases. The top-scored evidence window contained at least one complete
annotated span in 938 of 1,009 evidence-bearing cases and in 43 of the 51
missed contradictions. The matched routing comparison is in progress.
[Development comparison](../results/document-nli/comparison.json)
· [Held-out predictions](../results/held-out/document_only.json)

#### Where the document model missed contradictions

We joined the saved predictions for the 103-contract primary cohort to the original ContractNLI annotations by contract and hypothesis. All 189 gold contradictions had annotated evidence. The document model pooled information from multiple windows for its verdict. Here we inspect the single window its evidence head ranked highest. A span counts as covered when both character boundaries fall within that window. The coverage columns give case counts in the order **zero / some / all** complete annotated spans. A clipped span alone counts as zero.

| Hypothesis | Contradiction recall | Called Entailment | Called Not Mentioned | Correct: zero / some / all | Missed: zero / some / all |
|---|---:|---:|---:|---:|---:|
| nda-1 · Express identification | 18/27 (66.7%) | 5 | 4 | 0 / 0 / 18 | 1 / 0 / 8 |
| nda-2 · Technical information only | 61/74 (82.4%) | 2 | 11 | 7 / 11 / 43 | 0 / 1 / 12 |
| nda-3 · Oral information covered | 0/2 (0.0%) | 0 | 2 | 0 / 0 / 0 | 1 / 0 / 1 |
| nda-4 · Use only for the stated purpose | 1/7 (14.3%) | 6 | 0 | 0 / 1 / 0 | 4 / 1 / 1 |
| nda-5 · Sharing with employees | 0/1 (0.0%) | 0 | 1 | 0 / 0 / 0 | 0 / 0 / 1 |
| nda-7 · Sharing with third parties | 12/22 (54.5%) | 5 | 5 | 0 / 3 / 9 | 1 / 1 / 8 |
| nda-16 · Return or destroy on termination | 0/1 (0.0%) | 1 | 0 | 0 / 0 / 0 | 0 / 0 / 1 |
| nda-17 · Copying permitted | 18/22 (81.8%) | 4 | 0 | 0 / 1 / 17 | 0 / 0 / 4 |
| nda-19 · Obligations may survive termination | 0/4 (0.0%) | 2 | 2 | 0 / 0 / 0 | 0 / 1 / 3 |
| nda-20 · Retention after return or destruction | 28/29 (96.6%) | 0 | 1 | 1 / 3 / 24 | 1 / 0 / 0 |
| No gold contradictions (8, 10, 11, 12, 13, 15, 18) | — (0 cases) | 0 | 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| **All hypotheses** | 138/189 (73.0%) | 25 | 26 | 8 / 19 / 111 | 8 / 4 / 39 |

Among the 51 misses, 39 (76.5%) had every annotated span in the top window, compared with 111 of 138 (80.4%) correct contradictions. Of the eight misses with zero complete spans, two still overlapped a gold span and six had no overlap. Restricted use accounted for six misses in seven cases, all predicted Entailment. The two cases below examine that same error with different evidence available in the top passage.

- **Contract 565, hypothesis nda-4.** The top passage limits use to evaluating the transaction. Farther down, span 70 permits use of information retained in representatives’ memories, subject to intellectual-property limits. Reading the later exception changes how the visible restriction applies. No annotated span overlapped the top window.
- **Contract 451, hypothesis nda-4.** The top passage contains the evaluation-only rule, the exception allowing residual knowledge to be used for any purpose, and the definition of that knowledge (spans 35 and 38–40). A reader can identify the counterexample within this passage. The model still predicted Entailment.

**Exploratory reading.** One AI reviewer read 12 misses covering all ten hypotheses with gold contradictions and four correct controls. The sample was chosen deterministically before reading, with four misses per coverage category and controls from all three. The reviewer judged four missed passages sufficient, four insufficient, and four ambiguous. All four controls were judged sufficient, including one whose window clipped the beginning of a return clause but preserved the operative requirement. These judgments use the known labels, have no second reviewer, and describe this selected sample only. All benchmark labels were retained. [Case IDs, selection rule and reasons](../results/held-out/contradiction_error_analysis.json)

**Implication for EdgeLegal.** Koreeda and Manning had already identified exceptions and separated evidence as challenges in ContractNLI. Our result locates a narrower failure in EdgeLegal. The same incorrect verdict occurs with the operative exception outside the top passage and with it already visible. A targeted RAG lookup is worth testing on development contracts when a universal claim rests on a general rule or an unresolved definition. Compare reading the existing passage again with adding a retrieved exception or definition under the same verdict procedure, and count both corrected verdicts and newly introduced errors. This audit establishes where evidence appeared. It cannot establish what caused a pooled verdict or how much another lookup would improve accuracy. [Koreeda and Manning (2021), §5.2](https://aclanthology.org/2021.findings-emnlp.164.pdf#page=7)

#### From evidence window to selected citation

We replayed the local citation selector on the 1,037 development predictions. For each non-neutral prediction, it segments the highest-scored window into clauses and selects one by BM25 against the hypothesis. The verdict remains fixed. ContractNLI supplies flat text, so this replay treats each contract as one logical page and measures the selection that precedes PDF highlighting. We checked complete span containment after trimming boundary whitespace and excluded one whitespace-only span occurrence.

Among the 544 correct Entailment or Contradiction predictions, 511 windows contained a complete annotated span. The selected clause retained one in 406 cases. In each of the 105 losses, another available clause in the same window contained a complete span. On correctly classified contradictions alone, the corresponding counts were 62 and 48 out of 71. The median excerpt length fell from 2,700 to 1,110 characters. Under the stricter requirement that every annotated span be included, the window succeeded in 394 cases, the best available single clause in 381, and BM25's choice in 309. Choosing the best clause using annotations is a retrospective ceiling.

Across all 614 gold evidence-bearing cases, 406 had both a correct verdict and a selected clause containing a complete annotated span. This joint measure counts incorrect and missing verdict citations as failures. Gold overlap measures agreement with the benchmark. Human assessment of semantic support, comparison at equal excerpt length and verification of highlights on original PDFs remain open. [Per-case development replay](../results/document-nli/citation_selection_dev.json) · [Local evaluator](../backend/app/audit_citation_selection.py)

The loss of any-span coverage among the 544 correct evidence-bearing predictions was 19.3 percentage points (95% paired contract-bootstrap interval 15.2–23.5 points, 5,000 resamples across 61 development contracts). This descriptive interval compares the longer window with the selected clause. It does not estimate the improvement attainable by a new selector under a fixed reading budget.

#### Follow-up verdict model comparison

A DeBERTa-v3-large candidate combined 192-token window overlap, learned evidence pooling with an additional vector for weak or absent evidence, and evidence-score features. We fine-tuned it for three epochs on the same 7,191 training pairs and locked the checkpoint by development accuracy before evaluation. The selected checkpoint reached 928/1,037 (89.49%) on development. On the same 1,751 previously inspected test cases as the original model, accuracy increased from 89.09% to 90.81% (+1.71 points, paired contract-bootstrap 95% interval +0.57 to +2.86). Contradiction recall rose from 138/189 to 145/189 and false mentions fell from 79 to 74. Model 3 reached 90.05% on all 2,091 official test cases. The comparison estimates the effect of the complete candidate configuration. The citation replay above used the original model's saved evidence windows. [Paired comparison and class metrics](../results/document-nli-model3/final/model3-seed2026-stride192/paired_comparison.json)

### 5.5 Preliminary A/B/C comparison


The matched November pilot covered 51 cases across three development
contracts using GPT-OSS 20B through Groq.

| Configuration | Correct / 51 | Logical LLM calls |
|---|---:|---:|
| A — LLM only | 33 | 51 |
| B — pretrained NLI gate | 29 | 12 |
| C — fine-tuned NLI gate | 23 | 9 |

Config C would skip 42 calls, while 24 of those accepted verdicts were
wrong. The sample is too small to rank the configurations reliably. The
full held-out comparison, latency and resource measurements, and
confirmatory uncertainty estimates are pending. [Pilot report](../results/groq-pilot-20261110/report.md)

### 5.6 Exploratory reference lookup and agentic RAG

On all 1,037 development cases, BM25 top-five retrieval contained at
least one complete annotated passage in 548 of the 614 evidence-bearing
cases. Prioritizing the top clause's resolved reference targets under the
same 6,000-byte excerpt cap yielded 546. Both covered every annotated
span in 492 cases. The agent prototype can request a reference lookup,
neighboring clauses, or a new search. A synthetic smoke case confirmed
that it can request a second search and cite an exception found by
that search. The development pilot measures actual excerpt disclosure
and verdict quality. Offline replay of the matched fixed lookup policy
raised evidence coverage from 333 to 451 of 614 annotated development
pairs. At a separate 2,000-byte excerpt budget, reranked hybrid retrieved
contradiction evidence in 43/95 cases versus 32/95 for BM25. At 6,000
bytes both reached 70/95. These runs used different parser and packing
settings and report evidence coverage. The live pilot completed 14
development pairs. Document-level DeBERTa, top-five RAG, deterministic
lookup, and agentic lookup got 12, 9, 7, and 6 verdicts correct,
respectively. Contradiction recall was 4/6, 4/6, 3/6, and 2/6. The agent
requested no follow-up on the eight cases selected for missing evidence
and got all eight wrong. It sent 15,523 excerpt bytes versus 70,349 for
deterministic lookup. Neither recovered a DeBERTa error. These observations
are limited to one targeted development pilot.
[Live pilot](../results/reference-rag-dev/hard_live.json)
[Hard-case audit](../results/reference-rag-dev/hard_audit.json)
· [Excerpt budget results](../results/reference-rag-dev/context_budget.json)
[Retrieval audit](../results/reference-rag-dev/retrieval.json)
· [Live tool trace](../results/reference-rag-dev/live_tool_smoke.json)

## 6. Discussion

A confident prediction from one retrieved clause can become an erroneous
verdict about the whole contract. This matters especially for Not Mentioned:
an irrelevant clause may contain no evidence while another part of the
contract settles the question. Additional retrieval made more annotated
evidence visible, but the confidence-only rescue rule also replaced
correct Not Mentioned verdicts. Better evidence selection and a reliable
way to combine evidence across clauses are both needed.

With the classifier fixed, BM25 improved overall accuracy and recovered
more gold Not Mentioned cases than the other tested rankings. Reranked
Hybrid led on visible rank-one evidence and contradiction recall.
Retrieval quality should therefore be assessed alongside the verdicts
for each class. The multi-clause comparison will test whether these
rankings also improve decisions when the model uses several clauses.

The prepared-input result and the exploratory calibration check suggest
that confidence should be measured on the inputs the gate actually sees.
The 51-case pilot demonstrates the cost of accepting high-confidence
errors in that sample. Whether a revised gate preserves accuracy while
saving calls remains a held-out question. A final comparison should track
contradiction recall and false Not Mentioned verdicts alongside overall
accuracy and call rate.

## 7. Limitations

- ContractNLI uses 17 fixed hypotheses on NDAs. Other contract types and novel hypotheses remain untested.
- Evidence visibility measures complete annotated spans. A visible span may be insufficient by itself, and a retrieved clause without an exact annotated match may still contain relevant text.
- The annotated-input rerun selects errors and uses information unavailable during deployment. It estimates how often those errors change under prepared evidence.
- Several variants were compared on development data. The reported intervals describe those paired development comparisons. The 20 explored test contracts and prior test-set retrieval diagnostic must be disclosed in the final protocol.
- Benchmark input is supplied contract text, whereas the app receives PDFs. The small A/B/C pilot uses hosted Groq. It provides no evidence for fully local deployment or production latency.

## 8. Conclusion (development findings)

The current rank-one gate accepts many incorrect verdicts with high
confidence. Annotated evidence resolves many of those errors. On
development data, BM25 gave the highest rank-one accuracy and reranked
Hybrid caught the most contradictions. Multi-clause verdict evaluation
and the held-out accuracy and LLM-call comparison remain pending.

---

**Draft checklist before submission.** Verify the original training input
construction and related-work positioning. Freeze the evaluation protocol,
including prompts and contract grouping, before the final held-out run.
Replace provisional claims only when the matched results are available.

### Literature review and proposed comparisons

Bounded review updated 22 November. Literature coverage and novelty claims require fresh review before publication.

Original source: [literature_review.md](../researchpaper_claude/literature_review.md)

# EdgeLegal literature review and research decisions

Updated 22 November 2026. **Recommended paper question: When EdgeLegal gets an NDA verdict right, how much supporting evidence survives the step from the model's best window to the passage shown to the reviewer? Can local retrieval recover it within the same reading budget?**

The project already has a frozen classifier, annotated contract spans, saved predictions, a citation selector and a working PDF viewer. These make it possible to hold the verdict fixed and study an independently measurable failure. The contribution would be an empirical result, a reproducible selector comparison and a checked review interface. A claim of a new model, first use of legal RAG or first measurement of contract attribution would be contradicted by earlier work.

## What the local papers establish

**Coverage.** The research directory contains 14 PDFs representing 12 distinct works. SHA-256 comparison found two identical pairs: the two LegalWiz copies, and the two copies of Gokul et al. The project report, demo NDA and hypothesis playbook elsewhere in the workspace are project materials. The ten earlier topic notes include additional references, several represented locally by links only. The table covers every distinct research PDF. The following section checks additional primary sources with direct bearing on the proposed contribution. This is a bounded literature review, not a systematic search of all publications.

| Local paper and reading location | What the authors actually tested | What EdgeLegal has addressed, and what is still open |
|---|---|---|
| [Koreeda & Manning, ContractNLI](<../researchpaper_claude/Research-Papers/ContractNLI  A Dataset for Document-level Natural Language Inference.pdf>), §§3–5, Tables 3–8 | Document-level three-way inference on 607 NDAs, joint span identification and verdicts, segmentation, evidence aggregation and an oracle-evidence study. The paper analyzes exceptions, separated evidence and references to definitions. Table 3 also includes DeBERTa variants. | Our window-based model reaches 1,560/1,751 on our primary cohort. We tracked 51 missed contradictions and located complete evidence in many of their top windows. The new question concerns how much is lost when one window becomes one clickable clause. Treat their evidence ranking metrics and our single-quote coverage separately. |
| [Mantravadi et al., LegalWiz](../researchpaper_claude/Research-Papers/LegalWiz.pdf), §§3.2, 5–6 | Generates synthetic legal-style documents with six types of injected contradiction, mines sentence pairs using NLI and escalates predicted contradictions or uncertain pairs to GPT-4o. Its hybrid mining score concerns that constructed task. | Confidence gating and agent orchestration have direct precedent. We have real annotated NDA/hypothesis pairs and a frozen local decision path. The matched hosted comparison remains incomplete. Synthetic self-conflicts, mined sentence pairs and NDA verdicts have different units of evaluation. |
| [Reuter et al., Towards Reliable Retrieval in RAG Systems for Large Legal Datasets](../researchpaper_claude/Research-Papers/Reliable_Retrieval_Legal_RAG.pdf), §§3.3, 5.2–5.4 | Attaches document summaries to chunks to reduce retrieval from the wrong contract in a multi-document pool. Their qualitative example shows that retrieval can reach the right document and still return irrelevant boilerplate. They evaluate retrieval in isolation. | Our reviewer starts from an identified upload, so wrong-document retrieval is already controlled by the task. Within that upload we can trace a correct verdict through the evidence window and clause selector. Generating a summary for every contract to fix document identity has weak justification here. |
| [Bordia, Bonafide at LegalLens](../researchpaper_claude/Research-Papers/Bonafide_DeBERTa_Legal_NLI.pdf), §§3.2–5, Table 4 | Fine-tunes a lightweight DeBERTa-based encoder with synthetic paraphrases for complaint-to-case NLI. Reports 84.73% development macro F1 and 65.30% on the shared-task test leaderboard. | Small encoders for legal NLI predate EdgeLegal. Their labels and texts differ from NDAs. Their development/test difference motivates reporting splits and minority-class errors. A small independently reviewed paraphrase robustness test is feasible later. We have no result on arbitrary user-written questions. |
| [Gokul et al., Contradiction Detection in RAG Systems](<../researchpaper_claude/Research-Papers/Contradiction Detection in RAG Systems.pdf>), §§4–9 | Constructs conflicts within, between and conditional on multiple documents. It separates detecting a conflict, classifying its type and locating the conflicting documents. Prompting and localization results depend on model and setting. | We check a stated hypothesis against one agreement. We can adopt their separation between decision and localization when evaluating returned citations. Our three-way NLI label supplies no gold label for two clauses conflicting with one another. |
| [Cheng et al., ECON](../researchpaper_claude/Research-Papers/ECON_Evidence_Conflicts.pdf), RQ1–2 and limitations | Constructs and validates conflicting evidence for QA, then studies detection and how models choose among competing accounts. A model can favor one item without justifying its choice. The paper leaves domain-specific adaptation open. | A general rule and an overriding exception can jointly determine a contract verdict. We have examples of this behavior. A useful experiment can ask whether the selected evidence shows both pieces. Declaring every exception a contractual inconsistency would change the meaning of the task. |
| [Chen et al., FrugalGPT](<../researchpaper_claude/Research-Papers/FrugalGPT  How to Use Large Language Models.pdf>), cascade design and §5 | Learns a sequence of services and stopping thresholds against a cost budget. Savings depend on the task, service prices and examples used to learn the cascade. | Our manifests and response cache separate case-level escalation decisions from unique provider requests. We can measure local coverage today. Accuracy after escalation, calls saved at matched accuracy and actual monetary savings require completed paired outcomes plus a specified price basis. |
| [Ong et al., RouteLLM](<../researchpaper_claude/Research-Papers/ROUTELLM  LEARNING TO ROUTE LLMS WITH.pdf>), §§3.2, 5.1–5.5 | Uses preference data to route queries between stronger and weaker models. It compares routers with random allocation at a fixed call budget and shows transfer depends on the evaluation domain. | We applied the matched-budget idea to a different target, identifying missing contract evidence. Our trigger found 39 cases versus 37.0 expected from hypothesis-matched random selection. Learning whether an LLM would correct a verdict is a separate task requiring paired answers from both models. |
| [Guo et al., On Calibration of Modern Neural Networks](<../researchpaper_claude/Research-Papers/On Calibration of Modern Neural Networks.pdf>), §§4–6 | Evaluates whether confidence agrees with empirical correctness and fits temperature scaling on validation scores. A monotonic change to confidence can change routing without changing the winning class. | An earlier clause-gate pilot included grouped recalibration. It does not validate the later document model’s confidence. A reliability analysis of frozen scores by class and contract is affordable. Fitting multiclass temperature scaling needs full logits or class probabilities, which the saved document development prediction file does not contain. |
| [Maiya, OnPrem.LLM](../researchpaper_claude/Research-Papers/OnPrem.LLM.pdf), §§2–4 | Demonstrates an offline-capable document toolkit with local retrieval, model backends, source attribution and optional hosted services. It supplies a deployment pattern rather than a ContractNLI accuracy or leakage benchmark. | Our document-only benchmark used zero hosted inference calls. The RAG pilot recorded excerpt bytes. An offline network-blocked replay and an audit of actual outbound contract text could substantiate a narrow data-exposure claim. Fewer bytes alone cannot establish confidentiality or legal compliance. |
| [Liu, Seedat & Ive, Modeling Disagreement in Automatic Data Labeling](<../researchpaper_claude/Research-Papers/Modeling disagreement in automatic data.pdf>), §§3–6 | Models uncertainty in automatically labeled radiology observations, including disagreement under distribution shift, and examines sparse Gaussian process estimates. Its measurements concern clinical labels. | Four of 12 deliberately selected missed NDA cases had ambiguous readings in an exploratory AI review. We can use independent reviewers and preserve disagreements. That sample cannot estimate dataset-wide label noise or justify changing benchmark labels. |
| [Boussina et al., Development & Deployment of a Real-time Healthcare Predictive Analytics Platform](<../researchpaper_claude/Research-Papers/Development & Deployment of a Real-time Healthcare Predictive.pdf>), deployment and conclusions | Reports integrating predictions into a clinical system, including monitoring and connectivity interruptions at one institution. This is systems deployment evidence. | Our upload, citation and saved-report smoke tests establish that a demo path works. We can measure highlight accuracy, response latency and failure behavior on readable public PDFs. A clinical deployment paper provides no basis for legal accuracy or sustained production reliability. |

## Direct prior art beyond the local PDFs

- **The closest task comparison is broader than LegalWiz.** PAKTON uses a multi-agent legal workflow and evaluates ContractNLI. Appendix G describes full contracts, oracle-style span inputs, 2,091 test cases and four A6000 GPUs for local experiments. For a reproducibility check I inspected the authors' released `resultsPAKTON.json`. Its ten full-contract agent entries each contain 1,991 integer predictions without case IDs in that file. The linked full-contract dataset expands to 2,091 test rows, and the authors' scoring code filters invalid model outputs when computing scores. A paired comparison needs a verified row map and common handling of unresolved predictions. Assuming which 100 rows differ would make a head-to-head claim unreliable. [PAKTON, Appendix G](https://aclanthology.org/2025.emnlp-main.403.pdf) · [Pinned prediction file](https://github.com/petrosrapto/PAKTON/blob/d0e4e2589effc13af15bdaa1b9a4c5ee19f5004c/Experiments%20and%20Evaluation/Frontend/public/contractNLI/results/resultsPAKTON.json) · [Authors' evaluator](https://github.com/petrosrapto/PAKTON/blob/d0e4e2589effc13af15bdaa1b9a4c5ee19f5004c/Experiments%20and%20Evaluation/Quantitative/Classification%20Performance%20-%20ContractNLI/experimentsLibrary/src/experimentsLibrary/evaluation.py)
- **Attribution and abstention on this exact benchmark already exist.** Buchmann et al. compare citation and post-hoc retrieval, map ContractNLI spans to paragraphs, report evidence F1 and test evidence quality as a signal for selective prediction. Another study prompts LLMs to extract verbatim ContractNLI evidence, restricts the NLI comparison to positive evidence-bearing classes, and separately studies internal master agreements and amendments. EdgeLegal can measure the incremental loss at one specific step in a three-class product and validate what reviewers actually see. [Attribute or Abstain, §§4–5 and Appendix B](https://aclanthology.org/2024.emnlp-main.463/) · [Enhancing Contract Negotiations, §§3–6](https://aclanthology.org/2024.nllp-1.11/)
- **Published evidence selectors are stronger comparators than lexical search alone.** SENTLI aggregates sentence-pair NLI predictions for long documents and studies NLI as a retrieval signal. DocInfer builds a document graph, prunes paragraphs and selects evidence for inference. Its Table 5 reports 91.8% ContractNLI accuracy and evidence mAP of 0.956. Our 89.09% is on 103 of the 123 official test contracts. The original Stanford paper also reported a DeBERTa variant at .892 in its Table 3. Comparing decimal values across these cohorts or evidence metrics cannot rank the models. [SENTLI](https://aclanthology.org/2022.findings-emnlp.28/) · [DocInfer, Table 5](https://aclanthology.org/2022.emnlp-main.51.pdf) · [ContractNLI, Tables 3–4](https://aclanthology.org/2021.findings-emnlp.164.pdf)
- **The earlier access gap for local contract agents has been resolved.** An et al. describe a controller, specialist risk agents and a fusion agent grounded in enterprise policies and templates. They evaluate synthetic manufacturing contracts on a workstation with four RTX 3090s. Their unit of analysis is clause risk. EdgeLegal's narrower NDA inference task can measure evidence support and hosted disclosure on much more modest equipment. [Multi-Agent Orchestration of Local LLMs for Contract Review, §§3–4](https://doi.org/10.1145/3800227.3800266)
- **Precise snippets and RAG plus DeBERTa also have precedent.** LegalBench-RAG evaluates retrieval of minimal legally relevant text. The indexed IEEE publisher abstract for *Verifiable Legal Contract Question Answering Using Natural Language Inference Grounding and Knowledge Graphs* describes clause retrieval, tool-calling Qwen and DeBERTa verification. Direct full-text access failed, so we use it only to establish architectural overlap. These papers further narrow the proposed contribution to the measured loss at EdgeLegal's window-to-citation step and a matched-budget intervention. [LegalBench-RAG](https://arxiv.org/abs/2408.10343) · [IEEE publisher abstract](https://ieeexplore.ieee.org/abstract/document/11690878)
- **Other relevant lines of work.** Vaddi compares BM25 and dense retrieval with prompted small models on ContractNLI. Better Call CLAUSE provides perturbations for discrepancy detection, a possible external stress test with a different target. Published work also covers clause relationships for extraction. The older notes on LEGAL-BERT, DeBERTa, CALM, ReAct, Self-RAG, Adaptive-RAG, ACORD, ContraVis, ContractEval, fuzzy triage and the legal NLP survey provide background. A citation in those notes is not evidence that the authors tested our precise workflow. [Small-model study](https://arxiv.org/abs/2603.25944) · [Better Call CLAUSE](https://aclanthology.org/2026.findings-eacl.305.pdf) · [Multi-View Contract Graph](https://aclanthology.org/2026.nora-1.5/) · [Earlier search and notes](../researchpaper_claude/search_log.md)

## What the project has measured

Two additional threads from the earlier review remain relevant: CoAL-RAG for choosing legal retrieval strategies and CON-QA for partitioning local and hosted contract processing. They motivate task-specific measurements of lookup utility and transmitted text. [CoAL-RAG](https://arxiv.org/abs/2608.17536) · [CON-QA](https://arxiv.org/abs/2509.19925)

| Question | Verified result | What follows |
|---|---|---|
| Does giving the verdict model more contract context help? | On the same 1,037 development pairs, the five-clause logistic baseline scored 631 and document-level DeBERTa scored 893. The paired gain was 25.27 percentage points, 95% contract-bootstrap interval +21.70 to +28.93. | This establishes the difference between two systems. Input coverage, training objective and aggregator all changed. The contribution of evidence supervision alone remains unisolated. [Development comparison](../results/document-nli/comparison.json) |
| Does finding the right evidence guarantee a contradiction verdict? | The frozen model scored 1,560/1,751, including 138/189 contradictions. In 39/51 missed contradictions, the top window contained every annotated span. | Visibility and verdict correctness can diverge. The model pools all windows, and the individual sufficiency judgements are exploratory. Twenty previously inspected test contracts were excluded from the primary cohort and earlier retrieval inspection touched the full official split. [Error analysis](../results/held-out/contradiction_error_analysis.json) · [Cohort protocol](EdgeLegal_Project_Guide.md#64-proposed-held-out-protocol-2026-11-10) |
| Does adaptive lookup justify hosted calls? | In the matched 14-case development pilot, the document model scored 12, ordinary top-five RAG 9, fixed lookup 7 and agentic lookup 6. The agent made no follow-up requests. A separate deterministic trigger flagged 205/1,037 cases and caught 2/20 cases with both an incorrect verdict and incomplete evidence. | This implementation has no demonstrated accuracy benefit on these cases. The pilot is small and deliberately includes difficult cases. Matched provider outcomes for the full routing question remain pending. [Pilot](../results/reference-rag-dev/hard_live.json) · [Trigger audit](../results/document-nli/lookup_trigger_audit.json) |
| Does retrieval help under a tight text budget? | With 2,000 excerpt bytes, reranked hybrid exposed contradiction evidence in 43/95 cases and BM25 in 32/95. At 6,000 bytes both reached 70/95. | The observed benefit depends on the reading or disclosure budget. Evidence visibility is a separate outcome from the final verdict. [Budget audit](../results/reference-rag-dev/context_budget.json) |

## New feasibility result: evidence lost between a window and a citation

We replayed the local document route's citation selector on all **1,037 development rows**. It splits the saved top window into candidate clauses and chooses one by BM25 against the hypothesis. We used the real parser and ranker, original character offsets, source-order tie breaks, the frozen verdict and no model calls. ContractNLI provides flat text, so each NDA was treated as one logical page. This measures clause selection before PDF page matching. A complete annotated span must fit inside the selected boundaries after trimming edge whitespace. One whitespace-only annotation occurrence was omitted and no evidence-bearing case lost all its annotations.

| Among correctly classified cases requiring evidence | Cases | Top window contains ≥1 span | Selected clause contains ≥1 span | Best available single clause contains ≥1 span | Selected clause contains all spans |
|---|---:|---:|---:|---:|---:|
| Entailment | 473 | 449 | 358 | 449 | 267 |
| Contradiction | 71 | 62 | 48 | 62 | 42 |
| **Total** | **544** | **511** | **406** | **511** | **309** |

The selector lost the last complete span in **105 cases across 42 contracts**. In each of the 105, at least one alternative candidate in the same window still contained a complete span. The median length fell from 2,700 to 1,110 characters, so unbounded passages have a built-in coverage advantage. For the stricter all-spans outcome, the window reached 394/544, the best single candidate 381/544 and the actual choice 309/544. The best-candidate counts use annotations retrospectively and are ceilings for this candidate pool, not deployable accuracies. Across **all 614** gold evidence-bearing cases, **406** had both the correct verdict and a selected clause with at least one complete annotated span. Correctness and gold overlap remain separate from semantic sufficiency. The remaining 423 gold Not Mentioned cases have no positive span, and 74 received a false mention.

**Illustration.** In development contract 54, hypothesis nda-17 asks whether copying is permitted. The correctly predicted contradiction and its window include the clause prohibiting reproduction without written consent. The selector picks text about disclosing results to third parties without consent. It matches the language of permission while pointing the reviewer to a different obligation. A human can check this in the original text using the saved offsets. [Replay and per-case results](../results/document-nli/citation_selection_dev.json) · [Reproduction code](../backend/app/audit_citation_selection.py) · [Application selector](../backend/app/triage_model/document_infer.py)

## What to do with a student budget

The paired loss of any-span coverage in the development replay was 19.3 percentage points (95% contract-bootstrap interval 15.2–23.5). Ignoring annotated spans shorter than five whitespace-delimited words gave the same 511 and 406 counts. Improving the 406 is a realistic objective to test. The 511 remains an annotation-informed ceiling at the current candidate boundaries.

Planning estimates assume an existing checkout and checkpoint. A working GPT subscription is adequate for coding assistance. The main study below needs no paid model inference, cloud GPU reservation or new training. Calendar estimates are for a small team and depend primarily on reviewer availability.

| Priority and estimate | Experiment and control | Decision or deliverable |
|---|---|---|
| **1. Citation selection, 2–4 student workdays** | Keep the checkpoint, verdicts, windows and parser fixed. Compare the current lexical choice, a first-clause control, and one local alternative that can pair a candidate with a nearby exception or definition. For the controlled comparison, predefine how each method fits within identical character budgets, for example 600 and 1,200, and log actual lengths. Also report the actual unbounded app selector. Gold spans are used only for scoring. Group splits and confidence intervals by contract. | Primary outcome: correct verdict plus ≥1 complete gold span among all gold Entailment/Contradiction cases. Also report all-span coverage, character precision/recall, contradiction results and newly lost citations. A longer quote alone is insufficient evidence of a better selector. Predefine the comparison before scoring alternatives. For independent confirmation, reserve untouched contracts from a new public sample or clearly label any reuse of the previously inspected official test split as retrospective. If the selector fails, publish the measured trade-off and ceilings. |
| **2. Blinded support and PDF checks, 1–2 days if a second reader is available** | Draw a reproducible 60-case development sample across verdict classes, single/multiple gold spans, and wins/losses. Two readers independently judge whether quote(s) support the presented verdict, hide system identity and gold label, retain ambiguous cases, and show agreement before adjudication. Check displayed page, text and highlight separately on public readable PDFs with known location. | Student readers can evaluate textual support with a written rubric. Label this as student review. A faculty or legal reviewer can adjudicate difficult cases if available. Benchmark offsets alone do not establish page accuracy, and an independent reader is needed for any agreement statistic. |
| **3. Exposure and runtime, 0.5–1 day** | Instrument outbound requests on public documents. For the local path verify review after model download with external networking blocked. For fixed/agentic pilots count all transmitted contract excerpt bytes including repeated sends, plus call count, token counts, accuracy and unresolved results. Use the same hardware and record warm/cold latency. | Supports a bounded deployment claim such as zero outbound inference requests on the tested path, or a measured number of excerpt bytes. Keep hosted trials optional. This does not measure reidentification, security against attack or legal compliance. |
| **4. External comparison, conditional** | Prefer a released evidence selector or author predictions with verified document/hypothesis IDs. Score exactly the same cohort with the same treatment of missing answers. Keep official full-split reporting separate. Free GPU access, if available, can support a frozen inference run later. | Useful for a comparative performance claim. If alignment or compute is unavailable, report published results separately and center the paper on the within-system comparison. No additional three-epoch training is needed for priorities 1–3. |

**Where to stop.** A head-to-head win or state-of-the-art claim needs aligned inputs, protocols and metrics. A guarantee of safer legal decisions needs qualified legal reviewers and evidence from intended users. An effect of training supervision needs a controlled GPU ablation. Generalization to other jurisdictions, contract families, OCR scans or unseen question types needs suitable independent data. A real amendment-conflict benchmark needs linked agreements, dates, applicable parties, scope, precedence and reviewed labels. Opposite answers in unrelated NDAs merely establish that the parties agreed to different terms. Locality and excerpt size establish measurable aspects of disclosure, not formal privacy guarantees. None of these larger claims is necessary for the proposed evidence-selection paper.

**Cost of the deferred routing question.** The frozen hosted run prepared 1,698 unique prompts and has 132 valid cached responses. Its 1,566 outstanding prompts still require provider access, token capacity and elapsed quota windows. A chat subscription, by itself, supplies none of those saved verdicts. Prefer the completed document-only evaluation for the accuracy claim. Cite any eventual routing result separately, comparing identical cases and counting unresolved calls as errors. [Frozen routing protocol and progress](EdgeLegal_Progress.md#project-completion-priorities)

**Paper outline.** Use a title such as *From Verdict to Citation: Evidence Loss in Local NDA Review*. Lead with the paired window-to-clause result. Describe the fixed classifier and cohort next. Compare citation policies with the same reader budget, then present blinded support readings, PDF checks and the limits on generalization. The small agent pilot belongs in the discussion as a tested alternative. A cost or privacy result belongs in the abstract only after measuring the corresponding endpoint.

**Publication judgment.** The existing measurements support a focused applied evaluation or student/workshop submission after the team validates the selected citations and documents reproducibility. Venue acceptance is uncertain. The strongest immediate use of team time is a matched-length citation comparison and independent support review. Further threshold sweeps or a larger hosted agent trial do not resolve the observed citation problem.


## Earlier reading index (see `notes/` for the historical search)

| # | Paper | Year | Relevance |
|---|---|---|---|
| 1 | ContractNLI (Koreeda & Manning) | 2021 | The benchmark you evaluate on |
| 2 | LEGAL-BERT (Chalkidis et al.) | 2020 | Candidate triage backbone |
| 3 | DeBERTa / DeBERTaV3 (He et al.) | 2020/2021 | Candidate triage backbone |
| 4 | FrugalGPT (Chen et al.) | 2023 | LLM cascade prior art |
| 5 | CALM (Schuster et al.) | 2022 | Confidence-based early exit prior art |
| 6 | Adaptive-RAG (Jeong et al.) | 2024 | Small-classifier-routes-pipeline prior art |
| 7 | Dynamic Model Routing and Cascading: A Survey | 2026 | Background on routing and calibration |
| 8 | On Calibration of Modern Neural Networks (Guo et al.) | 2017 | ECE/temperature-scaling method citation |
| 9 | **LegalWiz** | 2025 | Closest local paper on the confidence gate |
| 10 | Can Small Models Reason About Legal Documents? | 2026 | Supports small-model-on-ContractNLI premise |
| 11 | Deterministic Fuzzy Triage for Legal Compliance | 2026 | Adjacent "triage" framing, no LLM, no ContractNLI |
| 12 | ContraVis | 2026 | HCI/visualization, complementary not competing |
| 13 | Multi-Agent Orchestration of Local LLMs for Contract Review (An et al.) | 2025 | Publisher methods verified in November, see above |
| 14 | ContractEval | 2025 | Adjacent LLM legal-risk benchmark |
| 15 | Better Call CLAUSE | 2025/2026 | Motivates why LLM-alone isn't fully trustworthy; also the within-document contradiction dataset for future multi-layer work (see Future Work section) |
| 16 | ACORD | 2025 | Dataset used by #11, contract drafting task |
| 17 | Summary-Augmented Chunking / LegalBench-RAG | 2025 | Legal RAG retrieval-quality background |
| 18 | ReAct (Yao et al.) | 2023 | Tool-use agent framing (for future cross-reference feature) |
| 19 | Self-RAG (Asai et al.) | 2024 | "Model decides it needs more context" framing |
| 20 | NLP for the Legal Domain: A Survey (Ariai & Demartini) | 2024 | Broad survey with an author preprint (arXiv:2410.21306) |
| 21 | Clash-of-Leges | 2025/2026 | Cross-document conflict detection precedent (statutory/constitutional law, not contracts) — closest analog for future cross-document layer |

### Oversized clause, retrieval and evidence experiments

Development-only experiments. Individual tables use different controls, parser configurations and evidence measures.

Original source: [report.md](../results/oversized-clause-dev/report.md)

# EdgeLegal development experiment report

The November offline comparisons use the 1,037 contract–hypothesis
pairs from 61 ContractNLI development contracts. Retrieval metrics use
the 614 pairs with annotated evidence. The 423 gold Not Mentioned pairs
are included in verdict metrics. A raw evidence hit requires a complete
annotated span in a retrieved clause. A visible hit additionally requires
that the span survive DeBERTa's 512-token pair limit. At depth three or
five, a hit means at least one candidate qualifies. All experiments in
this report use zero Groq calls. See the [separate A/B/C pilot](../results/groq-pilot-20261110/report.md)
for hosted LLM results.

## Oversized-clause parser comparison

Compared 1,037 paired ContractNLI development cases using top-one dense retrieval and the same fine-tuned DeBERTa model. No Groq calls were made.

| Measure | Baseline | Split |
|---|---:|---:|
| Top-one annotated evidence hits | 256/614 (41.7%) | 218/614 (35.5%) |
| Unmapped annotated evidence | 0/614 (0.0%) | 3/614 (0.5%) |
| Inputs over 512 tokens | 195/1,037 (18.8%) | 1/1,037 (0.1%) |
| Correct predictions | 534/1,037 (51.5%) | 571/1,037 (55.1%) |
| Confidently wrong predictions | 405/1,037 (39.1%) | 346/1,037 (33.4%) |
| False Not Mentioned | 244/1,037 (23.5%) | 156/1,037 (15.0%) |
| Confident false Not Mentioned | 212/1,037 (20.4%) | 123/1,037 (11.9%) |
| Mean tokens before truncation | 473.5 | 188.2 |

Contract 405 has 14,464 source characters. The default parser produced one
clause. The opt-in parser produced nine chunks, the largest 1,992
characters, preserving the sequence of all non-whitespace characters.
The opt-in setting applies after normal segmentation and short-fragment
merging. It preserves the heading and assigns each chunk its own ID and
the page of its starting character. Local checks covered ordinary clauses,
an oversized whitespace-free span, and a synthetic page boundary.

**Decision.** Keep the original parser as the default. The split improved
accuracy and reduced truncation, while raw evidence hits fell.

Evidence rates use cases with annotated evidence. Unmapped spans count as misses. Confidence uses the existing 0.95 threshold. These are development results and the parser option remains off by default.

[Per-case data](../results/oversized-clause-dev/cases.json)

## Evidence visibility and annotated-input diagnostic

The [visibility evaluator](../backend/app/evaluate_evidence_visibility.py)
measured span survival using tokenizer offsets. It also rescored 321
distinct wrong Entailment or Contradiction cases across the two parser
arms using their annotated evidence. A case wrong under both parsers
reused one annotated-input prediction.

| Measure | Default parser | Oversized-clause split |
|---|---:|---:|
| Visible rank-one evidence | 222/614 | 218/614 |
| Rank-one hits fully removed by truncation | 33 | 0 |
| Rank-one hits partially removed | 1 | 0 |
| Wrong annotated cases corrected by supplied evidence | 278/301 | 208/228 |

With the default parser, supplied evidence corrected 202/215 errors
where a span mapped elsewhere and 45/55 errors where a span was already
visible. The rerun uses annotations and selects errors, so those counts
describe the diagnostic intervention. Gold Not Mentioned has no positive
annotated span and was outside this rerun.

[Visibility states and annotated-input verdicts](../results/oversized-clause-dev/evidence-visibility.json)

## Top-three development comparison

The same 1,037 development cases were evaluated with the original parser and
fine-tuned checkpoint. Rank-one predictions match the saved baseline. The
alternate rule can replace a rank-one Not Mentioned verdict with a confident
Entailment or Contradiction from rank two or three when qualifying alternatives
agree. The main threshold is 0.95. No LLM calls were made.

| Metric | Rank one | Top-three rescue at 0.95 |
|---|---:|---:|
| Visible annotated evidence | 222/614 (36.2%) | 391/614 (63.7%) |
| Correct verdicts | 534/1,037 (51.5%) | 557/1,037 (53.7%) |
| Macro F1 | 0.464 | 0.482 |
| Contradictions correctly identified | 34/95 | 47/95 |
| Gold Not Mentioned correctly identified | 221/423 | 148/423 |
| Confidently wrong verdicts | 405 | 401 |

Of 185 overrides, 96 fixed errors, 73 introduced errors, and 16 changed
one wrong verdict to another. The net gain was 2.22 percentage points.
A paired bootstrap with 10,000 contract-level resamples gave a 95% interval
of −0.87 to +5.30 percentage points. The 0.90 and 0.98 sensitivity checks
each scored 558/1,037 and still lost substantial Not Mentioned recall.

Keep rank-one scoring as the live default. Test whether corroboration or
retrieval scores can improve the decision to override before a held-out run.

[Top-three per-case data](../results/oversized-clause-dev/top-three.json)

## Stricter override comparison

Replayed the same 1,037 cached development cases. The stricter rules filter
the existing 0.95 rescue decisions. Agreement requires both rank-two and
rank-three clauses to give the same positive label at confidence at least
0.95. The distance band keeps the selected alternate only if its cosine
distance is at most 1.15 times the rank-one distance, matching the existing
retrieval gap policy. No model reruns or LLM calls were made.

| Rule | Correct verdicts | Contradiction recall | Gold Not Mentioned recall | Errors fixed | New errors |
|---|---:|---:|---:|---:|---:|
| Top one | 534/1,037 (51.5%) | 34/95 | 221/423 | — | — |
| Original 0.95 rescue | 557/1,037 (53.7%) | 47/95 | 148/423 | 96 | 73 |
| Both extra clauses agree | 551/1,037 (53.1%) | 39/95 | 215/423 | 23 | 6 |
| Alternate within 15% distance band | 555/1,037 (53.5%) | 44/95 | 173/423 | 69 | 48 |

Both filters reduced new errors but gave up some correct overrides. Paired
95% contract-bootstrap intervals for the accuracy change versus the original
rescue rule were −3.38 to +2.22 percentage points for agreement and −1.64 to
+1.25 points for the distance band. Neither filter earned a change to the
live default. [Per-case decisions and metrics](../results/oversized-clause-dev/strict-overrides.json)

## Evidence verifier comparison

The [offline evaluator](../backend/app/evaluate_evidence_verifier.py) fit a
logistic regression model to recognize candidates that both contained a
visible annotated span and gave the correct verdict. Its inputs were
inference-time signals, including retrieval scores, clause agreement, model
confidence, lexical overlap, and input length. Annotations were used only for
training targets and scoring. There were 56 positive examples among 237
eligible candidates. Five development folds held out whole contracts. The
verifier could accept only a previously eligible 0.95 rescue override, at a
fixed verifier cutoff of 0.50.

| Rule | Correct verdicts | Contradictions caught | New errors | Errors fixed |
|---|---:|---:|---:|---:|
| Both extra clauses agree | 551/1,037 (53.1%) | 39/95 | 6 | 23 |
| Evidence verifier | 553/1,037 (53.3%) | 36/95 | 6 | 25 |

The verifier's out-of-fold AUROC was 0.804 and average precision was 0.489
for the candidate training target. The routing comparison gained two correct
verdicts overall but caught three fewer contradictions. It did not meet the
contradiction guardrail. This is a development comparison from cached model
outputs. No DeBERTa reruns or Groq calls were made.

[Fold membership, per-case decisions, and metrics](../results/oversized-clause-dev/evidence-verifier.json)

## Text-based evidence scorer

The [offline evaluator](../backend/app/evaluate_text_evidence_scorer.py)
trained a hypothesis-conditioned TF-IDF logistic scorer on 24,586 clause pairs
from 423 training contracts, with 4,553 visible-evidence positives. Negative
examples included clauses with high lexical overlap but no complete annotated
span. Annotation misses can make some of these weak negatives. The classifier
and vocabulary were fit on training data only. Both training and development
inputs use the text visible within the 512-token DeBERTa input window.

| Rule | Correct verdicts | Contradictions caught | New errors | Errors fixed |
|---|---:|---:|---:|---:|
| Both extra clauses agree | 551/1,037 (53.1%) | 39/95 | 6 | 23 |
| Text evidence scorer | 573/1,037 (55.3%) | 38/95 | 1 | 40 |

The fixed 0.50 cutoff filtered the existing 185 rescue candidates. The scorer
had AUROC 0.961 and average precision 0.896 for visible evidence within those
candidates. The paired 95% contract-bootstrap interval for the accuracy
gain versus agreement was +0.58 to +3.86 percentage points. The scorer
missed the contradiction guardrail by one case. Agreement uniquely got
three contradictions right, while the text scorer uniquely got two right.
The default stays unchanged. No DeBERTa prediction reruns or Groq calls were made.

[Per-case decisions and metrics](../results/oversized-clause-dev/text-evidence-scorer.json)

## Contract cross-reference audit

On all 1,037 development cases, the [offline audit](../backend/app/evaluate_clause_references.py)
reused saved BGE rankings and verified clause IDs and text against the default
parser. It scanned rank-one clauses for explicit numbered section, article,
paragraph, and clause references. A lookup required a unique exact numeric
heading in a different clause of the same contract. The audit skipped
self-references, ambiguous headings, and qualified references other than
references to the agreement. It did not expand subsection references to
parent headings or follow more than one hop.

Of 164 cases with a reference-like phrase, 47 across 11 contracts had at
least one resolvable target. The rank-one clause missed annotated evidence
in 21 of those 47. Adding the first resolvable target in text order
recovered a complete annotated span in five cases, four of which the
baseline classified incorrectly. This raised rank-one evidence containment
from 256/614 to 261/614. Four of the five recoveries were also missed by
the saved top three, so adding the first target to those results raised
containment from 443/614 to 447/614. Following all resolvable direct
references recovered nine rank-one misses across four contracts, including
seven misses from the top three. All recoveries were Entailment cases.

This is evidence containment in raw clause text. Visibility within
DeBERTa's 512-token window and verdict accuracy were not measured. The
audit used no model inference or Groq calls. The small gain under exact
heading matching supports prioritizing broader retrieval experiments
before building an agent for reference lookup.

[Per-case reference matches and evidence spans](../results/oversized-clause-dev/clause-reference-audit.json)

## Hybrid BGE and BM25 retrieval

The [evaluator](../backend/app/evaluate_hybrid_retrieval.py) compared the
same 1,037 development cases from 61 contracts. Both arms used the default
parser, BAAI/bge-small-en with Chroma cosine distance, and the same fine-tuned
DeBERTa checkpoint on the first clause at a 512-token limit. The hybrid arm
added per-contract BM25 with case-folded word tokens, k1=1.2 and b=0.75. It
combined the two rankings with equal-weight reciprocal rank fusion at k=60.
These settings were fixed for this run. One BGE rank-three boundary had a
floating-point distance tie. Both arms used the saved BGE order at that tie.
The BGE top-three prefix and rank-one predictions matched the saved baseline
on all cases. There were zero Groq calls.

| Metric | BGE | BGE + BM25 |
|---|---:|---:|
| Raw evidence in top one | 256/614 | 360/614 |
| Raw evidence in top three | 443/614 | 535/614 |
| Raw evidence in top five | 539/614 | 577/614 |
| Evidence visible in top one | 222/614 | 312/614 |
| Evidence visible in top three | 391/614 | 478/614 |
| Evidence visible in top five | 484/614 | 520/614 |
| Correct rank-one verdicts | 534/1,037 (51.49%) | 574/1,037 (55.35%) |
| Macro F1 | 0.464 | 0.508 |
| Entailments caught | 279/519 | 324/519 |
| Contradictions caught | 34/95 | 42/95 |
| Correct gold Not Mentioned | 221/423 | 208/423 |
| False Not Mentioned | 244 | 201 |
| Confidently wrong at 0.95 | 405 | 366 |
| Rank-one inputs over 512 tokens | 195 | 250 |

For visibility at each depth, at least one complete annotated span had to
survive within one candidate's 512-token clause–hypothesis input. Each
candidate was tokenized individually. The verdict model used rank one only.

The hybrid arm changed 370 first-choice clauses, fixed 104 verdicts and
introduced 64 errors. The accuracy gain was 3.86 percentage points, with
a paired 95% contract-bootstrap interval of +1.06 to +6.65 points. The
earlier text scorer got 573 correct using a separate override experiment.
The hybrid gain comes with more truncation and lower gold Not Mentioned
recall. Carry it forward as a retrieval candidate. Compare BGE and hybrid
with the same multi-clause scoring method on development data before
choosing a candidate for held-out evaluation.

[Per-case rankings, verdicts, and summary](../results/oversized-clause-dev/hybrid-retrieval.json)

## BM25 control and Hybrid reranking

The [evaluator](../backend/app/evaluate_retrieval_reranking.py) used the
same 1,037 development cases, parser, DeBERTa checkpoint, and 512-token
verdict input limit. BM25 used the same per-contract scoring and parameters
as the hybrid experiment, with document order breaking ties independently
of BGE. Every query matched at least one term. A frozen
`cross-encoder/ms-marco-MiniLM-L-6-v2` reranked only the saved Hybrid top
five, with a 512-token input limit and original Hybrid order breaking ties.
There were 4,787 unique reranker inputs, 390 uncached DeBERTa inputs, and
zero Groq calls.

| Metric | BGE | BM25 | Hybrid | Hybrid + MiniLM |
|---|---:|---:|---:|---:|
| Rank-one accuracy | 534/1,037 (51.49%) | 613/1,037 (59.11%) | 574/1,037 (55.35%) | 604/1,037 (58.24%) |
| Raw evidence in top one | 256/614 | 405/614 | 360/614 | 412/614 |
| Raw evidence in top three | 443/614 | 528/614 | 535/614 | 544/614 |
| Raw evidence in top five | 539/614 | 578/614 | 577/614 | 577/614 |
| Visible evidence in top one | 222/614 | 348/614 | 312/614 | 370/614 |
| Visible evidence in top three | 391/614 | 472/614 | 478/614 | 487/614 |
| Visible evidence in top five | 484/614 | 521/614 | 520/614 | 520/614 |
| Macro F1 | 0.464 | 0.539 | 0.508 | 0.541 |
| Entailments caught | 279/519 | 337/519 | 324/519 | 342/519 |
| Contradictions caught | 34/95 | 39/95 | 42/95 | 49/95 |
| Correct gold Not Mentioned | 221/423 | 237/423 | 208/423 | 213/423 |
| False Not Mentioned | 244 | 200 | 201 | 171 |
| Confidently wrong at 0.95 | 405 | 334 | 366 | 337 |
| Rank-one inputs over 512 tokens | 195 | 303 | 250 | 247 |

Paired 95% contract-bootstrap intervals were +3.95 to +11.38 percentage
points for BM25 versus BGE (+7.62), −6.46 to −1.06 points for Hybrid
versus BM25 (−3.76), and +0.77 to +5.11 points for reranked versus
plain Hybrid (+2.89). Reranking fixed 93 plain Hybrid errors and introduced
63. BM25 leads on development accuracy. Reranked Hybrid leads on visible
rank-one evidence and contradiction recall. These results support carrying
both candidates into the multi-clause comparison. A reranker on the BM25
shortlist would test whether its benefit also holds without dense retrieval.
An additional paired replay of the saved verdicts put reranked Hybrid
0.87 points below BM25, with a 95% contract-bootstrap interval of
−3.86 to +2.12 points. The development point estimates favor different
methods depending on whether overall accuracy or contradiction recall
is the priority.

[Per-case rankings, verdicts, and paired comparisons](../results/oversized-clause-dev/retrieval-reranking.json)

## Reproducing the offline runs

Run from the repository root with Python 3.11 and
`backend/requirements.txt`. The model-based runs use the team's
`backend/app/triage_model/checkpoints/current/best_model.pt` and the
configured Hugging Face model assets. The dataset goes in
`backend/data/contractnli/`. Run `python backend/app/data_setup.py`
if the dataset is missing. The text scorer uses the training and
development splits. These comparisons use no test labels or Groq keys.

| Module to run with `python -m` | Reads | Writes in this results folder |
|---|---|---|
| `backend.app.evaluate_oversized_clauses` | Development split and models | `cases.json` and the parser-only report |
| `backend.app.evaluate_evidence_visibility` | `cases.json`, development split, and DeBERTa | `evidence-visibility.json` |
| `backend.app.evaluate_top_three` | `evidence-visibility.json`, development split, and models | `top-three.json` |
| `backend.app.evaluate_strict_overrides` | `top-three.json` | `strict-overrides.json` |
| `backend.app.evaluate_evidence_verifier` | `top-three.json` | `evidence-verifier.json` |
| `backend.app.evaluate_text_evidence_scorer` | `top-three.json` and train/dev splits | `text-evidence-scorer.json` |
| `backend.app.evaluate_clause_references` | `top-three.json` and development split | `clause-reference-audit.json` |
| `backend.app.evaluate_hybrid_retrieval` | `top-three.json`, development split, and models | `hybrid-retrieval.json` |
| `backend.app.evaluate_retrieval_reranking` | `top-three.json`, `hybrid-retrieval.json`, development split, and models | `retrieval-reranking.json` |

Use `--out` with a separate directory when rerunning the parser evaluator
to preserve this report. To rebuild the dependent comparisons from scratch,
work in a separate checkout or preserve the saved artifacts before replacing
them. The top-three evaluator resumes from an existing `top-three.json`.
The [progress file](EdgeLegal_Progress.md) records the current
decision and the multi-clause training handoff.

For later RAG experiments with fixed excerpt budgets and model-directed lookup, see the [current progress](EdgeLegal_Progress.md#reference-lookup-and-agentic-rag).

### Five-clause logistic regression experiment

Development experiment. Some artifact links reflect its original separate checkout and may no longer resolve.

Original source: [EXPERIMENT_REPORT.md](../EXPERIMENT_REPORT.md)

# EdgeLegal’s five-clause experiment improved development accuracy

**Follow-up.** The frozen whole-contract model reached 86.11% on the same development cases. The [paired results](../results/document-nli/comparison.json) preserve this five-clause experiment as a baseline.

The five-clause logistic regression scored **631/1,037 (60.85%)**, up from **568/1,037 (54.77%)** for the one-clause logistic regression and **534/1,037 (51.49%)** for rank-one DeBERTa. The five-clause model exceeded the overall and Contradiction targets. It scored **203/423** on Not Mentioned, 17 below the target, so the experiment stopped at development evaluation.

## What the experiment added

The offline evaluator tests whether multiple individually scored clauses improve a verdict about the entire contract. It adds a second model after retrieval and clause scoring. The second model combines features from ranked clauses and predicts one of three verdicts for each contract and hypothesis.

- [`evaluate_clause_combiner.py`](../evaluate_clause_combiner.py) implements the pilot, feature generation, logistic regression training, and paired evaluation.
- [`evidence_visibility.py`](../evidence_visibility.py) holds the existing token-level evidence visibility check. The older [evidence evaluator](../backend/app/evaluate_evidence_visibility.py) imports the shared implementation.
- The experiment used EdgeLegal’s existing parser, BGE embedding wrapper, ChromaDB retrieval wrapper, and fine-tuned DeBERTa checkpoint. It ran offline with zero Groq calls and zero live-app changes. The held-out test set stayed untouched.

## How the dataset was generated

1. Read the original ContractNLI training and development splits. Each contract has 17 hypotheses. The resulting datasets have **7,191 rows from 423 training contracts** and **1,037 rows from 61 development contracts**. One row represents one contract and one hypothesis. The target is the original whole-contract annotation, one of **Contradiction**, **Entailment**, or **Not Mentioned**.
2. Parse each contract into clauses using EdgeLegal’s original segmentation settings with oversized-clause splitting disabled. Encode the clauses and hypotheses with `BAAI/bge-small-en` using normalized embeddings. Index the clauses in a per-contract ChromaDB collection with cosine distance and retrieve up to five clauses in ranked order, before the similarity-gap filter.
3. Score each retrieved clause as its own premise–hypothesis pair with frozen fine-tuned DeBERTa. The model applies a 512-token limit to the pair. The evaluator converts its logits to three softmax probabilities and records whether the original pair exceeded that limit. Batches group individual pairs for inference.
4. Build a fixed-width row with five ranked slots. Each slot contributes six values in this exact order.

| Position within slot | Feature |
|---:|---|
| 1 | DeBERTa probability of Contradiction |
| 2 | DeBERTa probability of Entailment |
| 3 | DeBERTa probability of Not Mentioned |
| 4 | ChromaDB cosine distance |
| 5 | Truncation flag, 1 when the original pair exceeds 512 tokens |
| 6 | Presence flag, 1 when a clause occupies the slot |

A contract with fewer than five clauses gets trailing zero-filled slots, including presence 0. Each exported feature row has an ordered array of 30 numeric values. Contract and hypothesis IDs are metadata, and the verdict is the training target. Gold evidence text, clause text, and evidence visibility are available in the per-contract records for auditing. Model input is limited to the numeric feature array.

The evaluator saves each contract atomically after all 17 hypotheses are processed. Checkpoints carry the manifest hash, which identifies the input files, cached model revisions and hashes, evaluator source, software versions, and retrieval and inference settings. The same command can reuse completed checkpoints when those inputs and settings match. Training feature table (original experiment artifact not present at this path) · Development feature table (original experiment artifact not present at this path) · Run manifest (original experiment artifact not present at this path)

## What the 10-contract pilot verified

The pilot sampled ten development contracts across the range of parsed clause counts, including the shortest and longest contracts. All **170** first-ranked clause IDs, texts, and DeBERTa verdicts matched the saved baseline. Across **765** present slots, the largest deviation from a probability sum of 1 was **1.32 × 10⁻⁷**. The contracts with one and four clauses produced **85** padded slots across their hypotheses.

The CPU pilot took **396.9 seconds** for the sample plus **17.1 seconds** of setup. Scaling the mean per-contract time across all 484 contracts gave an initial estimate of **5 hours 20 minutes**. The full evaluator reused the ten saved pilot contracts and checked rank-one parity against the saved baseline across all 1,037 development cases. Pilot results (original experiment artifact not present at this path) · [Saved rank-one baseline](../results/oversized-clause-dev/cases.json)

## Why logistic regression

Logistic regression is a simple way to learn how clause-level scores, retrieval distances, and flags relate to a contract-level verdict. It can learn different weights for different ranks and classes. Training two versions of the same model on identical rows makes the comparison interpretable. The change in input between the two logistic models is the addition of ranks two through five.

| Method | Inputs and prediction rule |
|---|---|
| Rank-one DeBERTa | Take the highest-probability verdict from the first retrieved clause. |
| Rank-one logistic regression | Fit a scaler and a three-class logistic regression on the six features from rank one. |
| Top-five logistic regression | Fit a scaler and a three-class logistic regression on all 30 features from the five ranked slots. |

Both logistic models fit their scaler and coefficients on the same 7,191 training rows. Both used `StandardScaler`, L2 regularization with fixed `C=1.0`, and the `lbfgs` solver with a 2,000-iteration cap. The run used fixed settings without hyperparameter tuning. DeBERTa supplied the features with frozen weights. The time-intensive work was generating the DeBERTa features. Fitting the two small regressions ran immediately after the feature tables were saved. Rank-one model (original experiment artifact not present at this path) · [Top-five model](../top_five_logistic.joblib)

## Results on the same 1,037 development cases

| Method | Correct | Accuracy | Macro F1 | Contradiction | Entailment | Not Mentioned |
|---|---:|---:|---:|---:|---:|---:|
| Rank-one DeBERTa | 534 | 51.49% | 0.4641 | 34/95 | 279/519 | 221/423 |
| Rank-one logistic regression | 568 | 54.77% | 0.4796 | 32/95 | 350/519 | 186/423 |
| Top-five logistic regression | 631 | 60.85% | 0.5579 | 40/95 | 388/519 | 203/423 |

Class columns show correct predictions divided by the number of gold cases in that class. Macro F1 averages the three class F1 scores equally.

Compared with rank-one logistic regression, top-five **fixed 131 cases** and **got 68 wrong that rank-one logistic got right**. The net gain was **63 correct verdicts**, or **6.08 percentage points** in accuracy. The extra clauses improved correct counts for all three classes relative to rank-one logistic regression. Rank-one DeBERTa still had the highest Not Mentioned recall.

| Target | Top-five result | Outcome |
|---|---:|---|
| At least 574/1,037 overall | 631/1,037 | Met by 57 |
| At least 39/95 Contradiction | 40/95 | Met by 1 |
| At least 220/423 Not Mentioned | 203/423 | Missed by 17 |

Machine-readable comparison (original experiment artifact not present at this path) · Per-case development predictions (original experiment artifact not present at this path)

## What the evidence and errors showed

Evidence visibility required at least one complete verbatim gold span to survive tokenization in a retrieved clause’s premise. Of the 614 development cases with annotated evidence, **222 (36.2%)** had visible evidence at rank one, **391 (63.7%)** by rank three, and **484 (78.8%)** by rank five. Ranks two through five therefore exposed annotated evidence in **262 additional cases**.

| Diagnostic for the 406 top-five errors | Cases |
|---|---:|
| Gold Not Mentioned case predicted as Entailment or Contradiction | 220 |
| Gold evidence was absent from the visible part of all five scored clauses | 55 |
| Evidence was visible, but each DeBERTa verdict on those evidence-bearing clauses differed from the contract verdict | 61 |
| An evidence-bearing clause had the correct DeBERTa verdict, but the combiner chose a different verdict | 70 |

These diagnostics describe the observed inputs and outputs. A visible annotated span can still omit surrounding context needed for the whole-contract verdict. Cases without visible evidence can reflect retrieval rank, segmentation, or truncation.

The development decision was to hold off on a held-out evaluation because top-five missed the Not Mentioned target. The proposed next experiment would use the saved training features and whole-contract folds to tune how much confidence is required to predict a mention. Any selected rule would be locked before checking the development targets again.

## Reproduce the completed run

The command below was run from the Part 2 EdgeLegal checkout. The original ContractNLI JSON files and fine-tuned checkpoint were read from a separate local EdgeLegal folder.

```powershell
python -u -m backend.app.evaluate_clause_combiner --data C:/Users/koman/OneDrive/Desktop/edgelegal/backend/data/contractnli --checkpoint C:/Users/koman/OneDrive/Desktop/edgelegal/backend/app/triage_model/checkpoints/best_model.pt
```

On another computer, replace the two absolute input paths. The evaluator also needs the saved baseline, installed EdgeLegal Python dependencies, and local Hugging Face caches for BGE and the DeBERTa base model. Use `--pilot-only` to run only the ten-contract pilot. Use a fresh `--out` directory for a new run, or reuse the same paths and settings to resume. The verified SHA-256 of the fine-tuned `best_model.pt` is `7ea45d37671897f04267f5a9e187a28790631362c8231c99757db620da1cbc61`. Run instructions (original experiment artifact not present at this path) · Run manifest (original experiment artifact not present at this path)

### Locked Model 3 training and results report

Checkpoint and paired results are the authoritative local Model 3 report. Website verification statements in the original report predate later QA.

Original source: [MODEL3_RESULTS.md](../results/document-nli-model3/MODEL3_RESULTS.md)

# EdgeLegal Model 3 results

**Website status, 30 November 2026:** Model 3 has since been connected to the local live review path. A real-checkpoint API smoke test passed; integrated benchmark parity and the complete browser workflow are still unverified. See [current product handoff](CURRENT_PRODUCT_HANDOFF.md).

Training completed on 25 November 2026. Report prepared on 26 November 2026.

## Executive summary

Model 3 correctly classified **1,590 of 1,751 ContractNLI test cases (90.81%)** on the same 103 contracts used to evaluate EdgeLegal's original document model. The original got **1,560 of 1,751 (89.09%)**. The gain was **1.71 percentage points** with a **95% paired contract-bootstrap interval of +0.57 to +2.86 points**. Model 3 caught seven more contradictions and made five fewer false mentions. [Matched comparison](../results/document-nli-model3/final/model3-seed2026-stride192/paired_comparison.json)

Epoch 3 was selected using the development set. It scored **89.49% on development** and **90.05% on the full official test split** of 2,091 cases. The latter score describes a larger set of contracts. The matched 1,751-case comparison measures the change against our original model. The final checkpoint and predictions are available for app integration and citation evaluation. [Run manifest](../results/document-nli-model3/final/model3-seed2026-stride192/manifest.json)

## What we trained

The input is one non-disclosure agreement (NDA) and one statement about it. The model returns **Entailment** if the contract supports the statement, **Contradiction** if the contract conflicts with it, or **Not Mentioned** if the contract supplies neither relation. ContractNLI supplies verdict labels and annotates supporting text for Entailment and Contradiction. [ContractNLI, Koreeda and Manning (2021)](https://aclanthology.org/2021.findings-emnlp.164/)

Model 3 fine-tuned an existing **DeBERTa-v3-large NLI checkpoint** on ContractNLI. We tested a larger encoder and changes to how it combines evidence because the original model still missed 51 of 189 contradictions on the matched test cohort. The experiment evaluates the combined configuration. [Trainer source](../kaggle_training/model3/train_document_v2.py)

1. The tokenizer pairs the hypothesis with each overlapping contract window. The **512-token limit includes the hypothesis and special tokens**, and consecutive contract windows overlap by **192 tokens**.
2. The encoder gives each window a representation. An evidence head scores each window. During training, annotations supervise whether a complete span falls in a window. Windows containing only clipped annotations are excluded from that part of the loss.
3. The model pools the window representations using their evidence scores. A learned extra vector gives the pooling step a way to represent weak or absent evidence. The classifier also receives four summary features from the evidence scores and produces a three-way verdict. For development and test predictions, the model receives the contract and hypothesis. The scorer joins the verdict to the benchmark label after prediction. [Evaluation runner](../kaggle_training/model3/run_model3.py)

| Setting | Model 3 run |
|---|---|
| Starting checkpoint | `MoritzLaurer/DeBERTa-v3-large-mnli-fever-anli-ling-wanli` |
| Pinned checkpoint revision | `b3546ea6b0346eb6f8d5d68b13c7dc6d0376b3d7` |
| Training / development | 7,191 pairs from 423 contracts / 1,037 pairs from 61 contracts |
| Epochs / random seed | 3 / 2026 |
| Optimizer | Fused AdamW, eight pairs accumulated per update, gradient clipping at 1.0 |
| Learning rates | Encoder and pooler 1e-5, new heads 5e-5, linear schedule with 10% warmup |
| Training objective | Three-way classification with 0.05 label smoothing plus evidence loss weighted at 0.5 |
| Runtime | Kaggle Tesla T4, FP16 mixed precision, gradient checkpointing |
| Software used | PyTorch 2.11.0+cu130, Transformers 5.20.2, Tokenizers 0.23.3, scikit-learn 1.6.1 |
| Checkpoint selection | Highest development accuracy, with ties broken by macro F1 and then earlier epoch |

The run used **about 13 hours 7 minutes** of measured training, development scoring and test scoring. Queueing, setup and artifact publication were additional. Checkpoint recovery was verified on Kaggle when a new session resumed epoch 1 at case 641. [Run manifest](../results/document-nli-model3/final/model3-seed2026-stride192/manifest.json) · [Final Kaggle execution log](../results/document-nli-model3/final/edgelegal-model3-segment-04.log)

## Development results by epoch

| Model | Accuracy | Macro F1 | Contradictions caught | Entailments caught | Not Mentioned caught | False mentions |
|---|---:|---:|---:|---:|---:|---:|
| Original document model | 893/1,037 (86.11%) | 0.8113 | 71/95 | 473/519 | 349/423 | 74 |
| Model 3, epoch 1 | 889/1,037 (85.73%) | 0.8011 | 73/95 | 470/519 | 346/423 | 77 |
| Model 3, epoch 2 | 916/1,037 (88.33%) | 0.8237 | 69/95 | 489/519 | 358/423 | 65 |
| **Model 3, epoch 3** | **928/1,037 (89.49%)** | **0.8427** | **73/95** | **489/519** | **366/423** | **57** |

Epoch 1 was four verdicts below the original. Epoch 2 improved overall accuracy while catching two fewer contradictions than the original. The selected epoch 3 corrected **45** original errors and introduced **10**, for **35 net additional correct verdicts** and **+3.38 percentage points** on development. The team used these cases to choose the checkpoint, so the test comparison is the more informative estimate of improvement. [Epoch history](../results/document-nli-model3/final/model3-seed2026-stride192/manifest.json) · [Saved development predictions](../results/document-nli-model3/final/model3-seed2026-stride192/dev_predictions.json)

## Test results on the same 103 contracts

| Metric | Original | Model 3 | Change |
|---|---:|---:|---:|
| Correct verdicts | 1,560/1,751 (89.09%) | 1,590/1,751 (90.81%) | +30 cases / +1.71 points |
| Macro F1 | 0.8503 | 0.8691 | +0.0188 |
| Contradiction recall | 138/189 (73.02%) | 145/189 (76.72%) | +7 correct |
| Entailment recall | 759/820 (92.56%) | 777/820 (94.76%) | +18 correct |
| Not Mentioned recall | 663/742 (89.35%) | 668/742 (90.03%) | +5 correct |
| False mentions | 79 | 74 | −5 |

Recall is the share of examples of a true class that the model labels correctly. Macro F1 gives equal weight to the three classes. A false mention occurs when a true Not Mentioned case gets an Entailment or Contradiction verdict.

Model 3 fixed **65** of the original model's errors and introduced **35**. Both models got **1,525** cases right and **126** cases wrong. Model 3 still missed **44 of 189 contradictions**. The paired interval accounts for cases from the same contract by resampling whole contracts. Both models made verdict predictions without hosted LLM calls for this comparison. [Paired test results](../results/document-nli-model3/final/model3-seed2026-stride192/paired_comparison.json)

### Full official test split

On **123 contracts and 2,091 pairs**, Model 3 got **1,883/2,091 correct (90.05%)**, macro F1 **0.8573**, with **168/220** contradictions, **917/968** entailments and **798/903** Not Mentioned cases correct. It made **105 false mentions**. The matched comparison above uses the 103 contracts from the original evaluation protocol. That protocol excluded 20 contracts inspected in an earlier diagnostic. Earlier retrieval diagnostics also used data from the official split. The checkpoint was locked on development before this test run. [Full-split summary](../results/document-nli-model3/final/model3-seed2026-stride192/summary.md) · [Test predictions](../results/document-nli-model3/final/model3-seed2026-stride192/test_predictions.json) · [Checkpoint lock](../results/document-nli-model3/final/model3-seed2026-stride192/locked_dev.json)

## What this supports for the paper and the app

- **Paper.** Report the **+1.71-point gain on identical cases**, the class-level changes and the paired interval. The larger backbone, overlap, pooling features and training settings changed together. The experiment measures their combined effect. An ablation would be needed to isolate the contribution of each change.
- **Citations.** The existing citation audit replayed the original model's evidence windows. Model 3's verdict scores leave evidence support, citation selection and PDF highlights as separate evaluation questions. Its saved predictions include top-window offsets for a follow-up.
- **App.** The original `DocumentReviewer` instantiates `DocumentNLI`. Model 3's weights require the `DocumentNLIV2` architecture and settings from the manifest. The offline GPU runner shows the model-loading procedure. For integration, check prediction parity on the same text, then verify the quoted clause, page highlight and latency on representative PDFs. [Model 3 inference reference](../kaggle_training/model3/run_model3.py)

## Teammate handoff and verification

Send **`document_v2_seed2026_stride192.pt` (1.74 GB)** separately from **`model3-teammate-handoff.zip`**. The ZIP contains this report, `HANDOFF.md`, source code, saved predictions, manifests, logs and evaluation inputs. Keep the checkpoint filename and put the file beside the run manifest if you want the relative link below to work after extracting the ZIP.

**Checkpoint SHA-256**

```text
6297b88ac52e3ca855af102d0fed0c25c697e356e68799f1d99e973a45baebd0
```

[Trained checkpoint](../results/document-nli-model3/final/model3-seed2026-stride192/document_v2_seed2026_stride192.pt) · [Private Kaggle run](https://www.kaggle.com/code/saimanideepkatta/edgelegal-model3-segment-04)

To reproduce the matched scores, run the following from the extracted ZIP root or the repository root using Python with scikit-learn installed. The script joins saved verdicts by contract and hypothesis and checks them against the original annotations. Recomputing these metrics requires no GPU, model weights or API key. [Comparison script](../kaggle_training/model3/compare_predictions.py)

```powershell
python -m kaggle_training.model3.compare_predictions results/document-nli-model3/final/model3-seed2026-stride192
```

### Groq routing pilot report

Small development pilot, not the completed held-out comparison.

Original source: [report.md](../results/groq-pilot-20261110/report.md)

# EdgeLegal Groq pilot report

**Run date** — 10 November 2026

The A/B/C pilot completed in **25 minutes 25 seconds** across **51 cases** from three ContractNLI development contracts (IDs 3, 44, and 405). One Groq key made 51 requests to `openai/gpt-oss-20b`. All 51 returned valid verdicts, with no retries or rate-limit errors.

## Results

| Config | Correct verdicts | Accuracy | Groq calls if run separately |
|---|---:|---:|---:|
| A · Groq for every case | 33/51 | 64.7% | 51 |
| B · Pretrained DeBERTa + Groq | 29/51 | 56.9% | 12 |
| C · Fine-tuned DeBERTa + Groq | 23/51 | 45.1% | 9 |

Each case used the same retrieved context and Groq prompt across configs, without a DeBERTa verdict hint. B and C reused A's saved answer when their classifier confidence was below 0.95. Reuse reduced actual requests from 72 to 51.

Config C skipped 42 of 51 calls (82.4%), but 24 of its 42 automatically accepted verdicts were wrong. A had the highest overall accuracy. B and C each caught three of four contradictions, while A caught two. The sample is too small to rank the configs on contradiction detection or draw conclusions about the full benchmark.

## Timing and quota

- Median Groq response time was **0.81 seconds**. Pacing against the token limit accounted for most of the elapsed time.
- Groq reported **89,509 tokens** (80,895 input and 8,614 output), averaging **1,755 per request**.
- Contracts 3 and 44 averaged **1,031** and **904** tokens per request. Contract 405 parsed into one long clause and averaged **3,330**.
- At the pilot average, 2,091 shared requests for the full test split would use about **3.67 million tokens**, or **19 daily quota windows** at 200,000 tokens per day. This is a projection from three contracts.

Before starting the full run, measure prompt lengths across the development split without calling Groq. That will show whether the long contract is typical and give a better estimate of the required quota.

The original per-case JSON remains in the companion EdgeLegal workspace at
C:/Users/katta/OneDrive/Documents/ChatGPT/EdgeLegal/groq-pilot-20261110.json.
This repository copy preserves the pilot summary.

## Canonical NDA checklist

Quick review uses the eight rows marked Quick. Full review uses all 17. These are research hypotheses and must be interpreted in context.

| ID | Topic | Scope | Hypothesis |
| --- | --- | --- | --- |
| nda-1 | Identification of confidential information | Quick and Full | All Confidential Information shall be expressly identified by the Disclosing Party. |
| nda-2 | Technical information only | Full | Confidential Information shall only include technical information. |
| nda-3 | Verbal disclosures | Quick and Full | Confidential Information may include verbally conveyed information. |
| nda-4 | Permitted use | Quick and Full | Receiving Party shall not use any Confidential Information for any purpose other than the purposes stated in Agreement. |
| nda-5 | Sharing with employees | Full | Receiving Party may share some Confidential Information with some of Receiving Party's employees. |
| nda-7 | Sharing with advisers or third parties | Quick and Full | Receiving Party may share some Confidential Information with some third-parties (including consultants, agents and professional advisors). |
| nda-8 | Notice before legally required disclosure | Quick and Full | Receiving Party shall notify Disclosing Party in case Receiving Party is required by law, regulation or judicial process to disclose any Confidential Information. |
| nda-10 | Confidentiality of the agreement itself | Full | Receiving Party shall not disclose the fact that Agreement was agreed or negotiated. |
| nda-11 | Reverse engineering | Full | Receiving Party shall not reverse engineer any objects which embody Disclosing Party's Confidential Information. |
| nda-12 | Independent development | Quick and Full | Receiving Party may independently develop information similar to Confidential Information. |
| nda-13 | Information from third parties | Full | Receiving Party may acquire information similar to Confidential Information from a third party. |
| nda-15 | Rights to confidential information | Full | Agreement shall not grant Receiving Party any right to Confidential Information. |
| nda-16 | Return or destruction at termination | Quick and Full | Receiving Party shall destroy or return some Confidential Information upon the termination of Agreement. |
| nda-17 | Making copies | Full | Receiving Party may create a copy of some Confidential Information in some circumstances. |
| nda-18 | Non-solicitation | Full | Receiving Party shall not solicit some of Disclosing Party's representatives. |
| nda-19 | Obligations after termination | Quick and Full | Some obligations of Agreement may survive termination of Agreement. |
| nda-20 | Retention after return or destruction | Full | Receiving Party may retain some Confidential Information even after the return or destruction of Confidential Information. |

## Audit coverage and limits

- Included the available research chronology, paper draft, literature review, retrieval report, five-clause report, Model 3 report and Groq pilot as dated source records above.
- Listed the canonical checklist directly from the application JSON.
- The current product overview and recent implementation state precede historical material so that dated defaults are not mistaken for current behavior.
- Machine-readable manifests and predictions remain the underlying source for numerical verification. This documentation pass did not rerun all inference or independently rescore every case.
- The literature review is bounded. It does not establish exhaustive global novelty or independently verify every prior-paper claim.
- Recent user-specific private uploads were not inspected. No credentials are included.

## Product API and page-level verification

The following API list and QA table describe the audited implementation and the dated QA run. Later visual and chatbot button changes passed a build but were not browser-tested after their last edits.

Local guarded endpoints below require the opt-in and loopback client, Host and Origin conditions enforced by `require_local_document_access`.

| Method and route | Purpose |
| --- | --- |
| `GET /health` | Backend process readiness. It does not prove model weights or Groq work. |
| `POST /upload` | Upload and index a PDF, return `doc_id`. |
| `POST /analyze` | Check one hypothesis and return `ReportResult`. |
| `GET /history`, `/history/documents`, `/history/{analysis_id}` | List or reopen older single-statement analysis records. |
| `GET /documents/{doc_id}/file` | Fetch an uploaded PDF. |
| `GET /analytics` | Summarize stored individual analyses. |
| `GET /research/metrics` | Research metrics used by the research page. |
| `GET /nda-review/checklist` | Return the fixed checklist and item statements. |
| `GET /nda-review/{doc_id}/coverage` | Return page count and unreadable page indices. |
| `POST /nda-review/{doc_id}/checks/{check_id}` | Run one fixed checklist check. |
| `POST /nda-review/{doc_id}/rules/check` | Check a custom statement. |
| `POST /nda-review/{doc_id}/checks/{check_id}/double-check` | Wider passage search and Groq-based check; distinct from the Model 3 check. |
| `GET /nda-review/{doc_id}/facts` | Extract narrow explicit key facts and duration. |
| `POST /nda-review/{doc_id}/ask` | Hybrid retrieval and Groq answer, with bounded history and optional verified selection. |
| `POST /nda-review/{doc_id}/explain` | Generate a paraphrase after checking the quote and numbers. |
| `POST /nda-review/{doc_id}/compare` | Compare a revision on narrow explicit fields. |
| `GET /nda-review/saved`, `PUT /nda-review/saved/{doc_id}` | List or save NDA snapshots. |
| `GET /nda-review/saved/{doc_id}`, `PATCH /nda-review/saved/{doc_id}/questions`, `GET /nda-review/saved/{doc_id}/pdf` | Reopen snapshots, update questions, or retrieve the saved PDF. |
| `DELETE /nda-review/{doc_id}` | Delete the local document and related index and review records. |

### Page-level QA snapshot

### Product pages

| Route | Result | Verification |
| --- | --- | --- |
| `/` | PASS | Landing links reach the Dashboard at desktop and mobile sizes. |
| `/dashboard` | PASS | Sidebar expands and collapses, upload reaches NDA review, and the page stays within 390 px and 320 px widths. |
| `/review/nda` | PASS | Both scope choices, upload and preparation, slow state, stop, resume, failed check, retry, save, chat during checks, sources, facts, rules, and revision. The live Quick run passed all eight checks in 51.7 s. Real Quick and Full timings were also collected in isolation. |
| `/review/sample-nda` | PASS | Bundled NDA opened to its citation. Zoom preserved the normalized highlight position and width. Escape restored opener focus. |
| `/review/terms` | PASS | Fictional terms rendered highlighted paragraphs. Clearing the review returned to the paste form. |
| `/review/offer` | PASS | Fictional explicit figure and the public La Jolla ambiguous dollar wording both produced the expected result and opened the original passage. |
| `/review/freelance` | PASS | Fictional and Transcat PDFs opened sources. Add, edit, and remove question controls and email preview worked. |
| `/compare` | PASS | Fictional offers passed filter and source switching. The public Century Aluminum and La Jolla PDFs passed source selection on both sides. |
| `/app` | PASS | Live Model 3 statement analysis completed and returned Entailment for the bundled confidentiality statement. Desktop live and mobile simulated. |
| `/history` | PASS | Current History loaded against the live API. The disposable live analysis and PDF reopened. |
| `/analytics` | PASS | Real dashboard rendered with the disposable analysis. The isolated SQLite test also verified the count. |
| `/reviews` | PASS | Quick and Full labels appeared in the list. Live disposable Quick deletion succeeded. |
| `/reviews/:id` | PASS | Live Quick reopen, edit, and PDF. Full and pre-profile snapshot exercised in the simulated browser and real isolated SQLite. Older Full print layout exercised through browser print invocation. |
| `/research` | PASS | Actual metrics loaded at both widths. The Dashboard link returned to the product. |
| `/privacy` | PASS | Processing descriptions checked against the local PDF, paste, checklist, Groq, rule, and revision flows. The sample link opened. |

## Detailed prior-work reading notes

These are dated research notes. They describe what was known when written, including planned ideas and early claims. The more recent literature review and the current status above take precedence where they conflict. Confirm cited papers and publication details before using them in a final paper.

### Reading note: 00-contractnli

Source: [original note](../researchpaper_claude/notes/00-contractnli.md)

# ContractNLI (the benchmark this whole project runs on)

**Citation:** Yuta Koreeda, Christopher D. Manning. "ContractNLI: A Dataset for Document-level Natural Language Inference for Contracts." Findings of EMNLP 2021.

**Links:**
- arXiv: https://arxiv.org/abs/2110.01799
- ACL Anthology (PDF, open access): https://aclanthology.org/2021.findings-emnlp.164.pdf
- Official site + baseline code: https://stanfordnlp.github.io/contract-nli/ , https://github.com/stanfordnlp/contract-nli-bert

**What it is:** 607 real NDAs, 17 fixed hypotheses (standard NDA clauses like "sharing with third parties is allowed", "confidentiality survives termination", etc.), each contract x hypothesis pair labeled Entailment / Contradiction / NotMentioned, plus gold evidence spans. Splits: train 423 / dev 61 / test 123 (matches what's already downloaded in `backend/data/contractnli/`). Original baseline: Span-NLI-BERT, which jointly predicts the label and the supporting span.

**Relevance to EdgeLegal:** This is the dataset and task definition the entire project is built on. Every claim in the paper needs to be evaluated on this same test split for comparability with the original paper and with the newer papers below that also use it.

**Gap it leaves open:** The original paper evaluates a single fine-tuned classifier standalone — no LLM-in-the-loop, no confidence-based escalation, no calibration check. That gap is exactly where a triage-routing paper can sit.

### Reading note: 01-legalbert-and-deberta

Source: [original note](../researchpaper_claude/notes/01-legalbert-and-deberta.md)

# The two candidate triage-classifier backbones

## LEGAL-BERT
**Citation:** Ilias Chalkidis, Manos Fergadiotis, Prodromos Malakasiotis, Nikolaos Aletras, Ion Androutsopoulos. "LEGAL-BERT: The Muppets straight out of Law School." Findings of EMNLP 2020.
- arXiv: https://arxiv.org/abs/2010.02559
- ACL Anthology (PDF): https://aclanthology.org/2020.findings-emnlp.261.pdf
- Weights: https://huggingface.co/nlpaueb/legal-bert-base-uncased

Domain-pretrained BERT on legal text (contracts, legislation, court cases). Strong track record on legal clause classification / NER; not itself an NLI-specific architecture.

## DeBERTa / DeBERTaV3
**Citation:** Pengcheng He et al. "DeBERTa: Decoding-enhanced BERT with Disentangled Attention." ICLR 2021.
- arXiv: https://arxiv.org/abs/2006.03654
**DeBERTaV3:** He et al. "DeBERTaV3: Improving DeBERTa using ELECTRA-Style Pre-Training with Gradient-Disentangled Embedding Sharing." 2021.
- arXiv: https://arxiv.org/abs/2111.09543
- Weights: https://huggingface.co/microsoft/deberta-v3-small (the size the Project Guide targets)

Disentangled attention processes premise and hypothesis jointly from layer 1 — the architectural reason the Project Guide gives for preferring it over a BiLSTM for this pairwise NLI task. Well-supported, non-legal-domain alternative to LegalBERT.

**Relevance:** These are the two candidate backbones named in the Project Guide (Section 3) for the triage classifier. No new search needed to justify picking one over the other beyond what the Guide already argues; cite both papers directly for the architecture choice.

### Reading note: 02-llm-cascades-and-routing

Source: [original note](../researchpaper_claude/notes/02-llm-cascades-and-routing.md)

# LLM cascades / confidence-based routing (the general-ML prior art for "triage")

This is the category that matters most for your novelty claim: the abstract idea of "a
cheap model gates calls to an expensive model" is NOT new in ML generally. Read this
note before writing your contribution paragraph.

## FrugalGPT
**Citation:** Lingjiao Chen, Matei Zaharia, James Zou. "FrugalGPT: How to Use Large
Language Models While Reducing Cost and Improving Performance." 2023.
- arXiv: https://arxiv.org/abs/2305.05176

Cascades cheaper LLM APIs before expensive ones, using a learned scoring function to
decide whether to accept a cheap answer or escalate. Foundational citation for "LLM
cascade" framing generally. Not legal-domain, not calibration-checked, not classifier-based
(cascades between LLMs of different cost tiers, not a small classifier + LLM).

## CALM (Confident Adaptive Language Modeling)
**Citation:** Tal Schuster et al. NeurIPS 2022.
- arXiv: https://arxiv.org/abs/2207.07061

Confidence-based early-exit *within* a single Transformer's layers to save compute per
token, not a two-model routing setup. Good citation for "confidence-gated early
termination" as a general principle, but architecturally different from your setup.

## Adaptive-RAG
**Citation:** Soyeong Jeong et al. "Adaptive-RAG: Learning to Adapt Retrieval-Augmented
Large Language Models through Question Complexity." NAACL 2024.
- ACL Anthology (PDF): https://aclanthology.org/2024.naacl-long.389.pdf

Trains a small classifier to predict query complexity and routes to different
retrieval/generation strategies accordingly (no-retrieval / single-step / multi-step).
Conceptually the closest "spirit match" outside legal NLP: a small classifier gating
which expensive pipeline runs. Worth citing directly as the RAG-side analogue of your
NLI-side triage idea.

## Dynamic Model Routing and Cascading for Efficient LLM Inference: A Survey
- arXiv: https://arxiv.org/abs/2603.04445 (very recent, ~March 2026)

**This is the single most useful search result for honestly framing your novelty.**
I had this survey fetched and summarized directly. Key findings:
- It categorizes routing into six paradigms: difficulty-aware, preference-aligned,
  clustering-based, reinforcement-learning-based, uncertainty-based, and cascading.
- **Calibration is NOT standard practice**: the survey states that verbalized/self-reported
  confidence in routing systems "consistently exhibit[s] low alignment between reported
  uncertainty and prediction correctness," and explicit ECE/reliability-diagram checks are
  described as largely absent from standard evaluation practice in this literature (its
  Section 9.2).
- **Legal-domain applications are not covered at all** in this survey — no mention of
  legal NLI, contract review, or contradiction detection anywhere in it.

So: confirmed by the field's own survey literature, from two independent angles
(routing-in-general AND legal-NLP-specifically), that calibration-checked routing is a
real, currently open gap — not something you need to hedge about, it's directly stated.

## Calibration methodology (cite this for your ECE/reliability-diagram method)
**Citation:** Chuan Guo, Geoff Pleiss, Yu Sun, Kilian Q. Weinberger. "On Calibration of
Modern Neural Networks." ICML 2017.
- arXiv: https://arxiv.org/abs/1706.04599

The standard citation for temperature scaling and Expected Calibration Error (ECE) as a
metric — cite this directly in your Section 6.2 methodology.

### Reading note: 03-legalwiz-CLOSEST-COMPETITOR

Source: [original note](../researchpaper_claude/notes/03-legalwiz-CLOSEST-COMPETITOR.md)

# LegalWiz and confidence-gated contradiction mining

**Citation:** "LegalWiz: A Multi-Agent Generation Framework for Contradiction Detection
in Legal Documents." arXiv, October 2025.
- arXiv: https://arxiv.org/abs/2510.03418
- Verified rule in [v2, §3.2](https://arxiv.org/html/2510.03418v2#S3.SS2) on 2026-11-10.

## Why this is the most important paper in this folder

Its pipeline already does the literal core mechanism your project is built around:
**an NLI classifier's confidence gates whether a case is accepted directly or escalated
to an LLM.** Specifically, its "Contradiction Mining Agent" runs staged filtering —
semantic similarity, then NLI classification (facebook/bart-large-mnli), then LLM
judgment (GPT-4o). Section 3.2 escalates pairs predicted as contradictions or with
NLI confidence ≤ 0.7, with
hybrid scoring weights derived from the model's own confidence. That is your triage
mechanism, already published, one year ago.

## Why EdgeLegal is still different (this is your differentiation paragraph, basically free)

1. **Dataset:** LegalWiz evaluates on 50 *synthetic* documents it generates itself (a
   fictional aerospace company, 6 injected contradiction types), not on ContractNLI or
   any established public benchmark. EdgeLegal evaluates on the standard, independently-
   annotated ContractNLI benchmark. Its final matched test comparison is pending.
2. **Purpose:** LegalWiz's goal is generating a *stress-test benchmark* for RAG systems
   (contradiction injection + detection as a data-generation pipeline). EdgeLegal's goal
   is evaluating whether the *triage decision itself* is trustworthy and worth the added
   complexity — a different research question even though the mechanism overlaps.
3. **Calibration — this is the clean, verifiable gap.** I had this paper's full text
   checked directly: it uses confidence-weighted scoring but performs **no calibration
   analysis** — no ECE, no reliability diagram, nothing verifying whether its 0.7
   threshold or its confidence-derived weights are actually trustworthy. That is
   explicitly the question your Project Guide's Section 6.2 makes mandatory. This is the
   single cleanest, most defensible sentence for your contribution paragraph: *"Unlike
   LegalWiz (2025), which uses NLI confidence to weight escalation decisions without
   verifying that confidence is calibrated, we explicitly evaluate whether the triage
   classifier's confidence is trustworthy enough to route on."*
4. **Comparison design:** LegalWiz doesn't run a no-triage baseline vs. pretrained-
   checkpoint vs. fine-tuned-triage comparison (your Configs A/B/C) or a McNemar
   significance test between configurations.

## Place in the current paper

Cite LegalWiz for the confidence gate and synthetic contradiction mining. PAKTON, DocInfer and Attribute or Abstain are more direct comparisons for the ContractNLI task, evidence selection and citation quality. The [current literature review](../researchpaper_claude/literature_review.md) separates those comparisons and records which outcomes EdgeLegal has measured.

### Reading note: 04-can-small-models-reason-about-legal-docs

Source: [original note](../researchpaper_claude/notes/04-can-small-models-reason-about-legal-docs.md)

# Can Small Models Reason About Legal Documents? A Comparative Study

- arXiv: https://arxiv.org/abs/2603.25944 (~March 2026, very recent)

## What it does
Evaluates 9 models (7 open-weight, 3B-9B parameters, plus GPT-4o-mini and Claude 3.5
Haiku) across 3 legal benchmarks — **ContractNLI**, CaseHOLD, and ECtHR — using 5
prompting strategies (direct, chain-of-thought, few-shot, BM25 RAG, dense RAG). 405
total experiments, bootstrap confidence intervals, McNemar's test between models. Total
cost: $62 via cloud APIs, no dedicated GPU — relevant data point for your own
no-GPU-team situation.

## Key finding
A Mixture-of-Experts model activating only 3B parameters roughly matches GPT-4o-mini on
average and beats it on legal holding identification. Architecture/training quality
matters more than raw parameter count. Best results still lag published fine-tuned
baselines by 3.5-4.1 points, so prompting-only small models aren't quite there yet.

## What it does NOT do (the gap)
Zero discussion of calibration, confidence scoring, or routing/escalation to a larger
model based on predicted difficulty. It's a pure "how good is small model X at zero/few-
shot legal reasoning" comparison — not a triage or cascade system at all. It supports
your premise (small models are viable on ContractNLI specifically) without touching your
actual research question (can a small model's *confidence* be trusted to *route*).

## Relevance
Good supporting citation for "small models are a credible choice for legal NLI tasks
including ContractNLI specifically" — strengthens your motivation section. Not a
competing paper.

### Reading note: 05-deterministic-fuzzy-triage

Source: [original note](../researchpaper_claude/notes/05-deterministic-fuzzy-triage.md)

# Deterministic Fuzzy Triage for Legal Compliance Classification and Evidence Retrieval

- arXiv: https://arxiv.org/abs/2603.07390 (~March 2026, very recent)

## What it does
Trains a RoBERTa-base dual encoder on ACORD (graded clause-relevance) then fine-tunes on
CUAD-derived binary compliance labels. Its "fuzzy triage" is a three-way decision band
from two learned thresholds: below τ_low = auto-noncompliant, above τ_high =
auto-compliant, in between = routed to human review. Grid-searched thresholds constrain
auto-region error to ≤2%.

## Why it's adjacent, not competing
- **No LLM anywhere in the pipeline** — deliberately avoids "opaque LLM copilots" in
  favor of a lightweight logistic head on cosine-similarity scores. Your escalation
  target (a local LLM) is exactly what this paper avoids.
- **Different datasets:** ACORD and CUAD, not ContractNLI.
- **Escalates to a human, not a bigger model.** Structurally a different kind of triage
  (classifier-to-human) than yours (classifier-to-LLM).
- **Calibration:** mentions ECE/"calibration metrics" as part of its evaluation
  methodology but does not report actual ECE values or reliability diagrams in results —
  so even here, the calibration check is more claimed than delivered.

## Relevance
Good citation for "triage" as an established framing in legal AI generally, and for
threshold-selection methodology (grid search under an error constraint is a legitimate
alternative framing to your validation-sweep approach) — but not a paper that overlaps
your actual contribution.

### Reading note: 06-contravis-and-multiagent-orchestration

Source: [original note](../researchpaper_claude/notes/06-contravis-and-multiagent-orchestration.md)

# Two more contradiction/contract-review papers, both worth knowing about

## ContraVis
**Author/year:** Unspecified authors (cs.HC), ~September 2026.
**Idea:** Models a legal contract as a typed paragraph graph (explicit cross-references +
semantic relationships) that both conditions an LLM's reasoning AND drives an interactive
visualization for a human lawyer reviewing flagged contradictions. Found that
graph-conditioned LLM reasoning catches more injected contradictions than standalone LLM
analysis as contracts get longer.
- arXiv: https://arxiv.org/abs/2609.27014

**What you need from it:** Not a competitor — it's a human-in-the-loop visualization/HCI
tool, not a detection method (no classifier+LLM routing, no calibration, no benchmark-
style evaluation). Cite it only if you build the cross-reference retrieval agent feature
later (its typed-paragraph-graph idea is directly relevant to that).

## Multi-Agent Orchestration of Local LLMs for Contract Review under Resource Constraints
**Author/year:** Yang An, Zhicheng Wu, Z. Yang, Shaolei Zhou, Ya-Qin Yin, Xueyong Wang,
Pinle Qin (2025). Proceedings of the 2025 5th International Conference on Big Data,
Artificial Intelligence and Risk Management (ICBAR 2025), Dongguan, China.
- DOI: https://doi.org/10.1145/3800227.3800266

**Updated 22 November 2026.** The publisher now exposes the methods and evaluation. An et al. decompose manufacturing-contract review into risk dimensions, retrieve from an enterprise knowledge base and fuse specialist agents' outputs. They compare against single-agent controls on 300 synthetic contracts. Their workstation used four RTX 3090 GPUs. This is direct prior art for on-premise agentic contract review under resource constraints. EdgeLegal evaluates a three-way verdict on public NDAs and can test the evidence retained in the selected citation with cached outputs. [Publisher article, §§3–4](https://doi.org/10.1145/3800227.3800266)

### Reading note: 07-adjacent-benchmarks-and-retrieval

Source: [original note](../researchpaper_claude/notes/07-adjacent-benchmarks-and-retrieval.md)

# Adjacent legal-NLP benchmarks and retrieval papers (background/positioning, not competitors)

## ContractEval
"ContractEval: Benchmarking LLMs for Clause-Level Legal Risk Identification in Commercial
Contracts." ACL Anthology, NLLP Workshop 2025.
- arXiv: https://arxiv.org/abs/2508.03080
- ACL Anthology: https://aclanthology.org/2025.nllp-1.19/

Benchmarks LLMs on identifying risky clauses in commercial contracts (not NDAs
specifically, not ContractNLI). Useful as a "the field is actively benchmarking LLMs on
legal clause-level tasks right now" citation; not a triage/routing paper.

## Better Call CLAUSE
"Better Call CLAUSE: A Discrepancy Benchmark for Auditing LLMs Legal Reasoning
Capabilities." EACL Findings 2026.
- arXiv: https://arxiv.org/abs/2511.00340
- ACL Anthology: https://aclanthology.org/2026.findings-eacl.305/

A benchmark specifically auditing where LLMs' legal reasoning goes wrong/inconsistent.
Good citation for motivating *why* you don't want to trust an LLM blindly on every case
(supports the "LLM alone isn't fully reliable, hence triage matters" framing) — but
again, not a routing/triage system itself.

## ACORD
"ACORD: An Expert-Annotated Retrieval Dataset for Legal Contract Drafting." ACL 2025.
- arXiv: https://arxiv.org/abs/2501.06582
- ACL Anthology: https://aclanthology.org/2025.acl-long.1206/

Graded clause-relevance dataset for contract *drafting* assistance (finding the right
boilerplate clause to insert), a different task from contradiction/entailment detection.
Mentioned here because the Deterministic Fuzzy Triage paper (note 05) trains on it —
useful if you want to understand that paper's setup, not directly relevant otherwise.

## Summary-Augmented Chunking (retrieval quality for legal RAG)
NLLP Workshop 2025 paper (title not separately confirmed; found via ACL Anthology,
pages 17-30 of the NLLP 2025 proceedings).
- ACL Anthology PDF: https://aclanthology.org/2025.nllp-1.3.pdf

Identifies "Document-Level Retrieval Mismatch" in legal RAG (retriever pulls from the
wrong document entirely due to lexical/structural similarity across legal documents) and
fixes it by prepending a short GPT-4o-mini-generated document summary to every chunk
before embedding. Evaluated on **LegalBench-RAG**, a benchmark suite covering CUAD, MAUD,
**ContractNLI**, and PrivacyQA.

**Two useful things here:** (1) LegalBench-RAG is worth knowing about as a broader
retrieval benchmark that already includes ContractNLI — check whether it's worth citing
or even using for a retrieval-quality robustness check alongside your own
`retrieval_accuracy_check.py`. (2) This paper is purely about retrieval-side accuracy, no
routing/triage/calibration content — relevant background for discussing why your
structure-aware clause parser + adaptive gap filter matter, not a competing method.

## The broad legal-NLP survey

Ariai, Mackenzie and Demartini survey legal NLP tasks, datasets, models and challenges. The available author preprint supplies background on long documents and scarce legal data. The empirical citation study should be compared with primary experiments on ContractNLI. [Author preprint](https://arxiv.org/abs/2410.21306) · [ACM publication](https://doi.org/10.1145/3777009)

### Reading note: 08-agentic-retrieval-tool-use

Source: [original note](../researchpaper_claude/notes/08-agentic-retrieval-tool-use.md)

# Agentic / tool-use retrieval papers (grounding for the cross-reference retrieval feature)

The opt-in lookup agent can follow a numbered reference, read adjacent
clauses, or issue another keyword search. Its [development comparison](EdgeLegal_Progress.md#reference-lookup-and-agentic-rag)
uses ordinary RAG and a deterministic lookup policy as controls.

## ReAct
Shunyu Yao et al. "ReAct: Synergizing Reasoning and Acting in Language Models." ICLR 2023.
- arXiv: https://arxiv.org/abs/2210.03629

The foundational "reasoning + tool-calling interleaved" agent pattern. Standard citation
for any LLM that autonomously decides to take an action (like an extra retrieval call)
mid-reasoning rather than following a fixed pipeline.

## Self-RAG
Akari Asai et al. "Self-RAG: Learning to Retrieve, Generate, and Critique through
Self-Reflection." ICLR 2024.
- arXiv: https://arxiv.org/abs/2310.11511

Trains a model to decide *when* retrieval is needed and to critique its own generations
against retrieved evidence. Relevant precedent for "the model decides whether it has
enough context," which is exactly the judgment call your cross-reference feature would
need to make.

## Adaptive-RAG
Already covered in note 02 (LLM cascades) — also directly relevant here as the
small-classifier-decides-retrieval-strategy pattern.

## How to use these
Cite ReAct for interleaving model decisions and tool calls, and Self-RAG
for deciding when more evidence is needed. EdgeLegal uses an existing LLM
in a bounded lookup loop. Use the matched pilot to assess its contribution.

### Reading note: 09-multilayer-contradiction-future-work

Source: [original note](../researchpaper_claude/notes/09-multilayer-contradiction-future-work.md)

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

Layer-specific precedents do not establish that combining them is a new research contribution. An amendment study needs a separate, scoped prior-art search, a genuine linked corpus and adjudicated cases. The student-budget priority is the fixed-verdict citation experiment in the [current literature review](../researchpaper_claude/literature_review.md). Multi-document comparison remains a future option.

## Current user decisions and unresolved concerns

- The user wants the product to cover NDAs, offer letters, terms and freelance agreements, with a distinct reason to use EdgeLegal alongside a general chatbot.
- The user asked for source-linked answers, yellow highlighting in the PDF, readable zoom, a larger chat, multiple pages and a foldable sidebar.
- Quick NDA review runs eight checks by default. Full uses 17. The user asked to see actual NLI labels, while live cards still translate the statuses.
- The user reported Add question and Double-check appearing unresponsive. Inline question editing, direct chat sending, and per-card status/error feedback were added; the final version needs browser testing.
- The user could not see their last two documents in History. My reviews stores explicitly saved NDA snapshots, while History stores older single-check analyses. Their actual latest two entries have not been verified.
- The user wants warm ivory, charcoal, green and frosted glass, with a floating navigation bar and a Home route. Recent changes passed the build and need visual testing.
- A WebGL living-gradient example and liquid-glass reference were proposed for selected landing and dashboard areas. The animated example was not implemented.
- The user wants speed improved. Actual CPU timings are recorded above. Batching, thread settings, caching and quantization remain unverified options.
- The user prefers to start the backend themselves. Avoid silently starting, stopping or replacing their service.

## Outstanding verification checklist

- Verify every saved experiment's manifest, cohort, settings and per-case outputs before publication. This pass summarized source records without recomputing every model.
- Review each source paper directly and update the bounded literature review before claiming novelty or comparing across benchmarks.
- Verify the real running backend's configured model, local storage and provider, without printing keys or private documents.
- Test recent chatbot, question, double-check and navigation changes in both themes and on mobile and desktop.
- Verify a live Full review through save and actual PDF export.
- Design hung-request recovery that accounts for the server continuing an in-flight request.
- Evaluate citation semantic support and PDF page/highlight accuracy independently.
- Complete the matched hosted routing evaluation before making call-savings-at-equal-accuracy claims.
- Benchmark any speed optimization against original verdicts and citation outputs.
