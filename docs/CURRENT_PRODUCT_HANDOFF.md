# EdgeLegal current product and engineering handoff

Snapshot: 30 November 2026. For the consolidated research, experiments and product overview, start with [EdgeLegal master context](EDGELEGAL_MASTER_CONTEXT.md). Inspect the current code and Git status before making changes. This is a handoff of the present state and user feedback, not a claim that every feature has passed end-to-end testing.

## Current implementation snapshot — 30 November 2026, latest session

This section supersedes older statements below when they conflict. Historical research results and old product descriptions remain for context. Verify current source and runtime before relying on a detail.

### User priorities and interaction style

- Build a commercially useful document workspace, with useful distinct pages for NDAs, offer letters, terms and conditions, freelance agreements, and document questions.
- The user values source-linked answers, yellow PDF highlights, practical questions, readable layouts, clear navigation, privacy transparency, and concise communication.
- Avoid presenting prototype features as evaluated legal advice or asserting privacy guarantees that have not been verified.
- They want a restrained Apple-inspired frosted-glass aesthetic, light and dark modes, forest green, charcoal and warm neutral colors, and compact navigation with a way back to the landing page.
- They asked for an animated WebGL gradient resembling the supplied Velaris component on the landing hero, dashboard welcome area and final call to action. They also discussed liquid-glass navigation. These were discussed and placed, but the supplied WebGL component was not integrated in this session.
- Their last visual feedback led to a simpler floating landing navbar, stronger blur and glass borders, a Home link in the workspace sidebar/header, and recoloring of the hero preview, ambient effects and final call to action. Build passed. The latest visual changes have not been browser-verified.

### NDA review and saved data

- The normal NDA review defaults to Quick, eight checks. Full selects all 17 ContractNLI checks before upload. Quick IDs are nda-1, nda-3, nda-4, nda-7, nda-8, nda-12, nda-16 and nda-19. The canonical research checklist is unchanged.
- The progress card shows upload/indexing, preparation, the active topic, elapsed time, completed count, estimate when applicable, slow-check feedback, and completion successes and failures. Failed items can be retried.
- Stop waits for the in-flight request, then pauses. Resume continues remaining items on the same upload. A request that never returns may leave Stop waiting indefinitely. Timeout and recovery remain open.
- Estimates are based on real runs on this machine for two extracted-text-size bands. After two successful checks the estimate adapts using successful warm check durations. Different hardware and document structures can be substantially slower or faster.
- Save writes a review snapshot and original PDF to the local backend. Saving validates the exact ID set and questions for the selected scope. Older clients default to Full. Older 17-item saved snapshots reopen as Full.
- Saved NDA reviews are under /reviews, the folder icon labelled My reviews. /history is a separate older single-statement analysis history. The user expected saved NDA PDFs on /history and was confused. They found /reviews afterward, but clearer cross-navigation or a unified view remains an open product issue. A previous turn was interrupted before adding the cross-link. Do not claim the latest two user PDFs exist without inspecting the user's running backend.
- User-facing finding cards map model outputs to labels such as Possible support, Possible conflict and Not found. The user previously requested Entailment, Contradiction and Not mentioned labels. This still needs product clarification or implementation.
- Add question now opens an editable draft on the finding. It is for asking the other party and remains in Questions to ask. On a saved review use Save questions for edits. Ask chatbot sends that edited draft directly to document chat, limited to 600 characters. The new button passed the frontend build but was not verified in-browser.
- Double-check runs a wider search. The card now shows a loading message and local failure feedback. A successful result can remain Not found and show the same wording on a repeat run, which the user interpreted as no action. The latest UI change was build-verified but not browser-verified. A clear completion indication for identical repeat results remains desirable.
- A user can use Key facts, custom rules and revision comparison. Save is available after the selected checklist has finished, including any failed checks.

### Chat, citations and privacy

- The NDA chat is beside the findings. It uses context from recent conversation turns, hybrid lexical BM25 and semantic retrieval, and Groq for query rewriting and grounded answers where available. PDF citations open the source page with a yellow highlight when a bounding box can be located.
- Source checking and fallback behavior need to be understood from app/nda_inspection.py. Groq may receive the question, recent chat context and relevant document excerpts. Do not call this fully local or private by default.
- Terms, offer, freelance and offer comparison use browser-side pattern-based demos. They do not currently share the NDA chatbot. Pasted terms are processed in the browser. The review pages are useful workflows but are not validated legal models.
- Data uploaded to local NDA review is stored by the local server and indexed. Explicit deletion removes the corresponding local PDF, index and review data; records at an external provider and previously exported copies are separate.

### Model and speed

- Model 3 is the trained document-level NLI checkpoint based on MoritzLaurer/DeBERTa-v3-large-mnli-fever-anli-ling-wanli. Its locked checkpoint is results/document-nli-model3/final/model3-seed2026-stride192/document_v2_seed2026_stride192.pt. The review adapter uses full document text, overlapping windows and one window per inference batch. Weights are loaded once and reused within the backend process.
- The measured device was an Intel Core i7-1355U using CPU PyTorch. Bundled two-page NDA Quick took 63.045 s cold and 17.901 s warm, including upload/indexing. Public four-page Actuate/Open Text NDA took 357.484 s warm Quick and 827.778 s warm Full. These timings are observations, not promises.
- CPU batching, thread tuning, caching safe repeated preparation and quantization were discussed as potential improvements. None has been implemented or proven to preserve outputs. Using retrieved excerpts in place of the full document changes model input and needs accuracy evaluation.
- CUDA is supported by the inference code when available with a compatible environment. The measured environment used CPU. Model 3 and Groq have different roles. Do not equate the model's results with Groq chat or imply evaluation numbers apply to another pipeline.

### Testing and known limits

- The 506-line temporary QA report docs/TEMP_REVIEW_QA_REPORT.md contains actual check timings, page-by-page tests, failures, retests, simulated responses, browser sizes, Groq smoke test and cleanup notes.
- The preceding QA exercised 15 routes at desktop and mobile. Stop, resume, slow response and failure/retry used controlled browser responses. The isolated 17-check model run was real. A real Quick review was saved, reopened, edited and deleted using a fictional fixture. Full snapshot compatibility was tested in isolated SQLite and simulated browser flows. A single live Full review through saving and exported PDF has not been verified.
- Later question/chat button changes and the latest palette, navbar, and Home link changes passed a frontend production build. They were not visually or end-to-end tested in a browser after the final changes.
- Current wait, loading feedback and chat controls should be checked with the running site. Avoid starting or stopping the user's backend; the user has asked to run backend commands themselves.
- On this machine localhost:5173 served EdgeLegal while 127.0.0.1:5173 served a separate AquaStress project. The API was previously on 127.0.0.1:8765, but confirm active services before drawing conclusions.
- The user pasted Groq credentials into the chat earlier. Do not reproduce keys or .env contents in documentation or logs. Groq settings may differ by environment. The example file is not evidence of the actual configured model.

### Most useful next steps

1. Verify the latest frontend changes in the browser at desktop and mobile sizes and in both themes, including Home navigation and actual glass contrast.
2. Test Ask chatbot and Double-check end-to-end on a disposable saved NDA, including a repeat with the same result, provider failure, and the saved question state.
3. Improve clarity between My reviews and single-check History, and inspect saved entries on the user's running backend before making claims about their missing PDFs.
4. Add a safe hung-request recovery path that preserves completed findings and correctly handles the backend continuing an in-flight inference.
5. Benchmark a CPU optimization against the same document, checking verdicts and evidence as well as speed.
6. If the user authorizes the discussed visual work, adapt the animated WebGL background and liquid-glass controls. Provide reduced-motion and no-WebGL fallbacks and keep reading areas legible.

## Project and user intent

EdgeLegal is a B.Tech major project combining research on document-level natural language inference with a product-style website. It began with ContractNLI, a dataset of NDAs and 17 hypotheses. The research predicts Entailment, Contradiction or NotMentioned for a statement against an agreement, with evidence. The paper and its evaluation are a separate workstream. Preserve research code, evaluation conditions, saved results and datasets when working on the website.

The user wants the website to be useful for more than a research demo. They explicitly asked for multiple navigable pages, practical commercial document use cases, a chatbot, offer letters and product terms. They want an explanation of why the workflow is useful alongside general-purpose AI: document-specific workflows, consistent checks, source-linked answers, yellow highlights in the PDF, comparison and questions to ask. These are product ideas and implemented workflows, not proof of a defensible commercial advantage. Do not invent customers, measurements, legal claims or privacy guarantees.

The user is frustrated with repeated small changes, poor navigation, cramped layouts, inaccessible upload controls, slow checks and confusing labels. They want direct action, concise communication, and a usable product rather than another planning handoff. When they ask to explain first, give a concise explanation and wait for approval before implementing.

## Historical user reports before the latest implementation

The following reports prompted the later implementation. Their status has changed. Use the current snapshot above and the QA report for verification and remaining issues.

1. The NDA review took more than two minutes and had completed only five of 17 checks. The sixth was processing. Each Model 3 check is run sequentially; this machine previously reported CPU-only PyTorch. At the time no measured ETA, stop control or slow-check feedback existed. These have since been added. A hung in-flight request can still block stopping.
2. The user reported the page stopped scrolling, could not ask more questions, and Add question / Remove question did not work as expected. Their screenshot shows a long list on the left and a sticky chat on the right, with the composer below the visible area. Reproduce these with the actual running app, including a long conversation and long list. Do not assume a CSS change alone fixes it.
3. The user asks to see the actual model labels **Entailment, Contradiction, Not mentioned**. Current review cards map predictions to possible support, possible conflict and not found. Preserve uncertainty where source evidence is missing while presenting the real model label. Inspect and handle existing saved review snapshots and the sample before changing the shape.
4. They want roughly 7–8 useful options or checks, rather than the current 17-card NDA checklist and many unexplained buttons. The 17 items are the existing research checklist, so make any user-facing selection an explicit product decision and keep research evaluation intact. Do not call an unchecked item absent. Avoid silently discarding historical results.
5. The user uploaded `offer-la-jolla.pdf` to the NDA review. The checklist therefore produced NDA topics such as reverse engineering, which were irrelevant. Make choosing the right document flow obvious. Offer letters, freelance agreements and product terms have separate existing pages with different capabilities.
6. Simplify the confusing Add question, Remove question and Double-check actions. Add question edits a draft list, and Double-check invokes a wider Groq-backed search, but neither is obvious. Verify actual actions and loading/error states before choosing wording or removing functionality.

These reports are historical context. Do not assume that all underlying usability concerns are resolved.

## Website routes

Frontend is React, TypeScript, Vite and Tailwind. Routing is in `frontend/src/App.tsx`. Product navigation is in `frontend/src/components/ProductNav.tsx`, currently a narrow collapsible icon rail implemented by changing body padding. The landing page still uses its own navbar. The live NDA and saved review routes are available only in Vite development on loopback; `/app`, `/history` and `/analytics` require loopback. Unavailable routes redirect to the sample.

| Route | Current behavior |
| --- | --- |
| `/` | Original landing page with links to dashboard, NDA review or a sample. |
| `/dashboard` | Product landing dashboard with a prominent NDA upload link and cards for terms, offers, freelance agreements and offer comparison. |
| `/app` | Older single-statement PDF analysis interface. Calls `/analyze`. |
| `/review/nda` | Upload a text-readable PDF and sequentially run 8 Quick checks by default or 17 Full checks. Findings, source PDF popup, chat, key facts, questions, rules, comparison and save are present. |
| `/review/sample-nda` | Fictional sample NDA and prewritten findings. No model call needed. |
| `/review/terms` | Browser-only pasted terms reader using keyword patterns over eight topics, source text highlighting and question builder. It is labeled demo, not evaluated. |
| `/review/offer` | Browser-only offer-letter PDF reader. Finds wording for nine topics and supports a narrow salary/probation promise check. Pattern matching is not an evaluated offer-letter model. |
| `/review/freelance` | Browser-only PDF checklist for client agreements, with source passages and an editable/copyable client email draft. Demo, not evaluated. |
| `/compare` | Side-by-side offer-letter wording comparison with two PDF sources. It does not calculate a general full-document diff. |
| `/reviews`, `/reviews/:id` | Locally saved NDA review snapshots and PDF, with notes/questions. |
| `/history` | Older individual analysis history, retained separately. |
| `/analytics` | Earlier local analysis analytics. |
| `/research` | Research page. |
| `/privacy` | Processing and deletion information. |

`ReviewWorkspace.tsx` renders finding cards, filter buttons, selected questions and a Radix PDF popup. `PDFViewer.tsx` renders the PDF with page navigation, zoom and amber/yellow bounding-box overlay. On a source click, the popup opens at the cited page and shows its quote. When coordinates are unavailable, the page and quote are shown without a fabricated highlight. View PDF opens the document and preserves an already selected citation. This has passed a build, but live browser interaction was not fully reverified after the latest changes.

## Model 3 and live backend

The model is the project's fine-tuned **MoritzLaurer/DeBERTa-v3-large-mnli-fever-anli-ling-wanli**, called DocumentV2 Model 3. It takes the complete contract and a hypothesis, splits the input into 512-token pairs with 192-token overlap, pools evidence windows with a learned null sink and evidence statistics, and returns a contract-level label. The checkpoint selected from epoch 3 is `results/document-nli-model3/final/model3-seed2026-stride192/document_v2_seed2026_stride192.pt`. The handoff adapter and architecture were copied into `backend/app/triage_model/model3/`. The original model checkpoint and prediction hashes match the locked manifest. The supplied handoff training/runner script hashes differ from the original manifest; do not silently describe the adapter as benchmark-identical.

`backend/app/agent/live_service.py` uses Model 3 for live `/analyze`, NDA checklist checks and custom NDA checks when `EDGELEGAL_REVIEW_ENGINE=auto` and the checkpoint exists. `model3` explicitly requires the checkpoint. `legacy` selects the prior confidence-routed pipeline. The reviewer loads lazily, validates the checkpoint hash, and is reused behind a lock. The model's strongest real evidence window is mapped from the exact concatenated page text into page-specific citations. `nda_review.py` verifies citations against the PDF. Model 3 inference itself does not call Groq.

The current website sends 8 Quick checks by default or all 17 Full checks one after the other. Model 3 is a large CPU workload, especially on longer documents. The model predicts a verdict, but its highest-scored evidence window is not automatically proof that the verdict is correct. Model confidence is not a calibrated guarantee. Selected windows can span multiple clauses or pages.

Verified during integration: the actual checkpoint returned a result through a local `/analyze` API smoke test and produced highlights on a two-page synthetic PDF. Both `/analyze` and the NDA checklist route were also exercised with a stubbed model. This is not an end-to-end validation of all website interactions or prediction parity with the original GPU benchmark. CPU FP32 and benchmark CUDA FP16 can differ.

## Research results and limits

The saved Model 3 run reports 928/1,037 development correct (89.49%), macro F1 0.8427. On the full previously inspected 2,091-case ContractNLI test split it reports 1,883 correct (90.05%), macro F1 0.8573, and contradiction recall 168/220 (76.36%). On the matched 1,751-case cohort the baseline scored 1,560/1,751 (89.09%) and Model 3 1,590/1,751 (90.81%). Keep these denominators distinct. These results concern NDA document-level NLI, not offer letters, freelance agreements or the website chatbot. See `results/document-nli-model3/final/model3-seed2026-stride192/summary.md`, `manifest.json` and `paired_comparison.json` for authoritative artifacts.

## Chatbot and retrieval

`frontend/src/components/DocumentChat.tsx` is integrated beside the findings on live and saved NDA reviews. It shows questions, answers and source buttons, retains conversation in component memory, and submits up to three previous question/answer pairs. Clicking a source opens the PDF popup. A selected finding/source passage can be sent for explanation. A suggested follow-up is shown when the answer cannot be grounded. It is not yet a general-purpose cross-document chatbot and has not been tested comprehensively in a live browser after the redesign.

`POST /nda-review/{doc_id}/ask` in `backend/app/nda_review.py` calls `ask_pdf` in `backend/app/nda_inspection.py`. With history, Groq attempts to rewrite the latest question as a standalone search query; if rewriting fails, a short prior message is combined with the question. Retrieval uses the existing indexed clauses, BM25 lexical ranks and BGE semantic results, fused by reciprocal rank. It validates source text against the actual PDF and returns citation objects, then Groq generates an answer from selected passages. Invalid selected quotes are rejected. No retrieved evidence produces an explicit not-found result; provider failure can fall back to related passages. Generated answers and source relevance still need evaluation; matching a quote to a PDF is not proof that the answer is correct.

Model checks use `review_lock`. Chat uses a separate `chat_lock` so it can run while the checklist runs, and deletion takes both locks. The key facts tool and old Ask the document panel still exist, so chat is duplicated in the UI. Reassess concurrency and deletion, request cancellation, repeated clicks, stale state and loading messages when fixing the reported UX.

An isolated mock retrieval check verified contextual-query handling, a located source bounding box and rejection of an invented selection. A complete real Groq-backed browser test was not completed. Some source locations may lack a highlight when PDF text cannot be located uniquely. No LiteParse integration was added; existing PyMuPDF and clause parser are used.

## Privacy and access

The local backend stores original uploaded PDFs, a Chroma clause index and SQLite history/saved reviews. `EDGELEGAL_ENABLE_LOCAL_NDA_REVIEW=1` enables guarded local routes, and requests and origins must be loopback. These guards are not multi-user ownership or hosted authentication. Do not enable public uploads without an actual ownership and retention design.

Some chat, explanation and wider-check operations send questions and selected excerpts to Groq. Browser-only offer/freelance review uses local PDF extraction, and the terms reader works on pasted text in the browser. A delete control removes the local document and associated saved/indexed data. A previous isolated synthetic canary test checked PDF, SQLite, Chroma files and logs after deletion. Downloaded reports, clipboard copies and records at external providers are outside that deletion. Avoid claiming zero retention or complete privacy. Never print, commit or share actual `.env` credentials in documentation. Credentials were previously pasted in this chat; handle them as sensitive.

## Running locally

Backend, from `EdgeLegal_CodeBase/backend`:

```powershell
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8765
```

Frontend, from `EdgeLegal_CodeBase/frontend`:

```powershell
npm run dev
```

The frontend defaults to `http://127.0.0.1:8765` through `frontend/src/lib/api.ts`. `VITE_API_URL` overrides it and is read when Vite starts. The backend reads `backend/.env`, including the local-review opt-in; actual secrets must stay in that file and out of logs. Restart the backend after backend edits if it is running without `--reload`.

Ports 8000 and 8001 were occupied during this session. Port 8765 was also occupied by a backend previously started by the assistant. The user explicitly prefers starting the backend themselves. If binding fails, inspect the port owner and avoid stopping an unrelated process. Do not start or stop their servers without a task-specific reason.

## Real test documents

`real_documents/` contains four text-based PDFs rendered from public SEC filings: an Actuate/Open Text NDA, a Transcat consulting agreement and two executive offer letters. `real_documents/SOURCES.txt` records the original URLs. These are reconstructed PDF presentations of filing HTML, so formatting and page numbers differ from the original filings. They are useful interaction fixtures, not labeled correctness benchmarks.

## Latest verification and repository state

The QA report records real Groq and Model 3 checks, page-level browser tests and controlled simulations. Later inline question, chatbot and design changes passed a build but have not been browser-verified. Complete live adapter benchmark parity remains unchecked.

The checkout has many pre-existing modified and untracked files across product and research. Preserve them. Do not reset, clean or assume they all belong to one change. The project documentation has mixed dates and older descriptions; use this handoff for current product context and research artifacts for metrics. Re-read relevant code and reproduce user-reported failures before making the next fix.

## Earlier proposed actions for the next AI

1. Start with the user's latest complaint above. Run the website with the user's cooperation if their backend is not already running. The user has explicitly said they want to start the backend themselves. Do not start, stop, restart, or replace their server silently.
2. Reproduce with a readable NDA and separately with `real_documents/offer-la-jolla.pdf`. The latter is an offer letter, so the NDA checklist produces irrelevant confidentiality findings. Record exactly which route, document type, backend port, UI state, HTTP status and browser error correspond to each failure.
3. Check page scroll, sidebar expansion, chat composer access at different viewport sizes, source popup open/close, zoom, buttons, and chat after multiple messages. Reproduce during the checklist and once it finishes. Check browser devtools errors and network calls without printing private document text.
4. Time indexing, first model load and each check independently. Distinguish a live but slow CPU request from a hung request. Treat changing concurrency as an engineering change requiring measurement, not an automatic speedup. Each Model 3 inference currently takes a model lock.
5. Verify the implemented Quick and Full review scopes and improve document-type clarity. The user explicitly wants labels Entailment, Contradiction, Not mentioned. Keep any uncertainty or unverified evidence visible. Preserve the full ContractNLI research checklist and compatibility with existing stored snapshots.
6. Verify the corrected interactions with the actual frontend and API, including the model or a clearly identified stub, then report exactly what was tested. The last UI changes were built but the user later reported they did not work.

## Architecture and data flow

### Live upload and indexing

`POST /upload` in `backend/app/main.py` receives a PDF, creates a UUID, writes it beneath `EDGELEGAL_UPLOAD_DIR` or `backend/uploads`, and calls `live_service.index_document`. PyMuPDF reads page text into `PageBlock` objects. `parsing/clause_parser.py` segments those pages into clause records containing an ID, source text, page number and optional section heading. `embeddings/embedder.py` uses `BAAI/bge-small-en` through sentence-transformers. The vectors and metadata go into a persistent Chroma collection named `live_<document UUID>`, under `EDGELEGAL_CHROMA_DIR` or `backend/live_chroma_db`. The document filename and page count are recorded in SQLite. A scanned or image-only PDF with no extracted clauses is rejected.

The NDA page sends a generic upload name to the backend and keeps the original browser filename for an explicit saved-review snapshot. The older `/app` flow sends its uploaded filename. Upload and indexing occur even though the full-document Model 3 path does not require semantic retrieval for its verdict. Chat and wider review do depend on indexed or extracted content. The frontend accepts up to 15 MB in the NDA form, but do not assume all backend upload limits are enforced identically across endpoints.

### Direct analysis and Model 3

`POST /analyze` takes `doc_id` and `hypothesis`; it runs under `document_operation()` and log suppression. The API returns `ReportResult`: `label`, `reasoning`, `cited_clauses`, optional `model`, `source`, `confidence` and optional `triage`. A citation contains `id`, `text`, `page`, optional `bbox`. Older stored reports may lack `model`, and older paths may return a triage object. Preserve their compatibility.

`run_agent` first determines the engine. In auto mode, if the default checkpoint exists, it chooses Model 3. If the checkpoint is missing and no explicit checkpoint/mode requires it, the older pipeline remains available. `EDGELEGAL_REVIEW_ENGINE=legacy` selects the older path. `EDGELEGAL_REVIEW_ENGINE=model3` or `EDGELEGAL_MODEL3_CHECKPOINT` requires the model path. There are additional legacy research-oriented flags such as `EDGELEGAL_AGENTIC_RAG`, `EDGELEGAL_RETRIEVAL_MODE` and `EDGELEGAL_DOCUMENT_CHECKPOINT`. Inspect their precedence in `live_service.py` before changing engine selection. `backend/.env` is loaded by `main.py`, while already-set process environment variables take precedence by default.

Model 3 reads page text and concatenates pages with two newline characters. It gets `[start, end]` offsets for its top evidence window and maps intersections back to each page. `_locate_citations` uses PyMuPDF text search for bounds. For this model path page relocation is disabled. NDA review verifies that the normalized cited text occurs on the stated page before returning it. `NotMentioned` returns no evidence citation. A source may be present but lack a `bbox`, so it is essential that UI can show quote and page without falsely claiming a precise yellow highlight.

### NDA checklist and saved results

`backend/app/nda_checklist.json` is the data source for the 17 checks. `NdaReviewPage.tsx` fetches it, uploads the PDF, gets coverage, then awaits each `POST /nda-review/{doc_id}/checks/{check_id}` in a loop. Partial results are appended as they arrive. An AbortController aborts client-side work on unmount; do not assume that aborting an HTTP client request stops an in-flight Python model inference.

`runNdaFinding` in `frontend/src/lib/ndaReview.ts` converts API reports into the UI's `ReviewFinding`. Current normal mappings are: Entailment with citations → `possible_support`, Contradiction with citations → `possible_conflict`, NotMentioned → `not_found`, or `needs_evidence` if pages were unreadable. Missing citations for evidence-bearing labels also produce `needs_evidence`. Request errors become `failed`. The UI object does not currently persist the raw NLI label. Therefore an apparently simple relabel is not lossless for older saved findings. A migration or explicit backwards-compatible rendering is needed to display authentic labels without turning unknowns into fabricated verdicts.

`SaveNdaReview` in `backend/app/saved_nda_reviews.py` validates a maximum of 100 findings and 100 questions. `SavedFinding.status` accepts only `possible_support`, `possible_conflict`, `needs_evidence`, `not_found`, and `failed`. SQLite `saved_nda_reviews.snapshot_json` holds coverage, findings, and questions. The row has document ID, browser-supplied filename, checklist name/version, timestamps, check count and failed count. Saving is explicit after the checklist completes. My Reviews searches filenames and can filter failed reviews. Older single-check analyses stay accessible in History rather than being grouped into snapshots.

The shared `ReviewWorkspace` maintains the active source, filter and local or controlled question text. A finding's Add question opens an inline editable draft and adds it to Questions to ask. Ask chatbot sends a valid draft to the NDA chat. Remove question removes it. Questions can be copied. The latest inline changes still need browser verification. `NdaWorkspace` also stores up to ten custom free-text rules under `edgelegal.nda-rules.v1` in browser localStorage, runs them through the same check API and maintains separate temporary findings.

### Chat and document operations

The current chat is mounted only where `ReviewWorkspace` receives a `documentId`, principally live or saved NDA reviews. Browser-only offer and freelance PDFs do not have an indexed backend document ID, so they do not automatically get the hybrid-RAG chatbot. `/app` uses its own layout and single-statement panel. The product needs a deliberate shared upload/chat workflow if the user expects every document type to have the same chatbot.

The client sends `question` of up to 600 characters, up to six recent conversation turns and an optional selection with page and quote. It keeps messages in React memory only, and leaving or remounting the component clears them. Follow-up context is passed both to query rewriting and answering. The backend validates turn roles and lengths, and verifies a selected excerpt against the stated PDF page. The client shows an Explain this passage action for the currently selected source. This is a clicked finding or citation; arbitrary PDF text selection is not implemented.

Hybrid retrieval loads indexed clause IDs, texts and page metadata from Chroma, ranks BM25 keyword hits, obtains up to 12 BGE semantic hits, drops semantic distances above 0.8 and combines ranks using `1 / (60 + rank)`. It selects up to seven candidates and checks their normalized text against each cited page. `make_citation` uses PyMuPDF search and only supplies a bounding box when normalized page text contains the quote once. A selection is inserted ahead of candidates after validation. The Groq prompt requests JSON answer and source IDs, treats inputs as data, and instructs it to answer only from excerpts. Source IDs are allowlisted, but semantic faithfulness and the explanatory answer are not independently verified. On unavailable/invalid Groq output it returns related candidates; on no candidates it returns `not_found`.

`review_lock` serializes standard NDA checks and several write operations. `chat_lock` is independent of `review_lock` so chat can run while a checklist inference is active. Delete acquires `review_lock`, then `chat_lock`, before removing data. Other behavior still depends on UI `busy` flags. This concurrency change has not been stress-tested against long-running inference, simultaneous chat, deletion and navigation. Avoid deadlocks, index recreation or inconsistent saved state when modifying it.

### Other PDF and text modes

`pdfChecklist.ts` is the shared browser-side PDF reader for offer letters and freelance agreements. It extracts text using the PDF.js worker, maintains page numbers and approximate text bounds, matches topic patterns and constructs source citations. `offerReview.ts` contains nine offer-topic patterns. `freelanceReview.ts` contains eleven topic patterns for payment, scope, revisions, acceptance, ownership and exit. These are keyword/phrase matches rather than Model 3 analyses. They can miss alternative wording or conditions; show relevant wording and sources rather than a risk score or legal verdict.

`offerPromise.ts` supports comparisons for explicit gross base pay and probation duration. It requires compatible currency and time basis, uses exact numeric parsing, rejects ambiguous or qualified cases, and gives an unverified result when the source is insufficient. The offer comparison page compares extracted snippets, labels different/matching wording and needs review, and links to either PDF. It does not compare complete contracts or infer which offer is better.

`termsReview.ts` matches pasted text against eight topics such as cancellation, refunds, recurring charges, data sharing/retention, disputes, liability and changes. It stores text in page state, returns exact text offsets for its text viewer and labels the mode unevaluated. It does not fetch URLs. No claim of non-NDA benchmark accuracy is justified.

### SQLite and deletion

`history_db.py` defines `documents`, `analyses`, and `saved_nda_reviews`. A history analysis includes a hypothesis, label, confidence, source, timestamp and `report_json`; older reports and old documents must continue to load. The database path is `EDGELEGAL_HISTORY_DB` or `backend/edgelegal_history.sqlite3`. `saved_nda_reviews.py` creates and updates snapshots via that same database. Schema changes must preserve old data and be tested with previously saved rows.

`nda_delete.py` removes the relevant Chroma collection, compacts its SQLite file with secure deletion and a WAL checkpoint where applicable, deletes saved-review, analysis and document rows with SQLite secure deletion, and removes the uploaded PDF. It is designed to retry missing resources. A partial failure can leave data and returns an error; preserve retry behavior. Prior canary testing was isolated and is not a universal guarantee about backups, storage media, browser downloads or third-party records.

## API reference for implementation work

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

## Validation checklist for the next implementation

- Use synthetic documents and isolated temporary upload, SQLite and Chroma directories for tests. Never overwrite the user's existing history or PDF uploads.
- Test desktop and small screens, scrolling to the chat composer, keyboard focus, sidebar collapse, modal escape/close, page navigation and zoom.
- Test a source with a bounding box, an unavailable/ambiguous box, multi-line text and multiple pages. Confirm the shown quote is genuinely present on the cited page.
- Exercise chat before, during and after a long checklist run. Verify follow-up rewriting, unrelated or missing information, a provider failure, invalid source IDs and an invalid selected quote. Never claim the Groq-generated explanation is independently verified merely because the quotation exists.
- Check saved snapshots created before any label or schema change. Test user rules, retry, deletion, old History and the `/app` analysis path.
- Check false-negative and wrong-topic behavior on documents of different types. An offer letter uploaded to the NDA checklist must not silently be represented as evaluated for offer-letter terms.
- Run `npm run build`, appropriate backend checks and a real browser/API flow when available. State separately which checks used model/provider stubs, and record any tests that could not run.
- Avoid restarting the user's backend or editing `.env` credentials. Changes to `VITE_API_URL` require restarting Vite. Backend code requires reload or restart.

## Detailed project orientation

### What the user expects from a new AI

- Read this handoff before suggesting changes.
- Inspect the actual files touched by the next task.
- Ask what the user wants only when the choice changes the task materially.
- Treat the earlier request to explain before implementing as applying when the user explicitly requests it.
- Do not repeatedly propose the same small feature as the next step.
- Do not claim a page is complete because it compiles.
- Show the user where a feature lives in the interface.
- Keep the user informed without long process narration.
- Give concise answers when the user asks for speed.
- Preserve the user's existing data and uncommitted files.
- Distinguish implementation from verification.
- Distinguish an observed error from a suspected cause.
- Avoid assuming the user's browser points to the latest running server.
- Preserve the user's research results when editing product behavior.
- Use realistic document examples and identify their original sources.
- Do not call generated example text a real signed agreement.
- Give the three NLI labels the user requested clear visibility.
- Keep unfamiliar labels and controls understandable.
- Make navigation and an upload entry point easy to find.
- Make the chatbot large enough to use comfortably.
- Make the document readable without forcing the user into a tiny panel.
- Avoid overwhelming users with many redundant controls.
- Provide meaningful progress feedback for long operations.
- Preserve evidence links when simplifying finding cards.
- Clarify whether a review is an NDA checklist or another document workflow.
- Do not represent a pattern match as a benchmarked legal conclusion.

### User-visible outcomes currently expected

The intended product is a collection of related workflows.

- A user should understand where to begin from the dashboard.
- A user should be able to navigate back to the dashboard.
- A user should be able to select an appropriate document type.
- A user should be able to upload a readable PDF.
- A user should see that a review is running.
- A user should understand which stage is taking time.
- A user should be able to inspect completed findings during a long review.
- A user should see the model's real verdict when applicable.
- A user should see when the model could not provide verified evidence.
- A user should be able to ask a question about the uploaded document.
- A user should be able to ask a follow-up question.
- A user should be able to open a source citation.
- A user should see the relevant page and a yellow highlight when coordinates are known.
- A user should still see the quote when coordinates cannot be located.
- A user should be able to read the PDF at a useful size.
- A user should be able to zoom and change PDF pages.
- A user should be able to close the PDF popup and resume their task.
- A user should understand which text is sent to Groq.
- A user should be able to draft a question when wording is unclear.
- A user should know whether a result is saved or only in the current session.
- A user should be able to remove locally stored review data.

These are expected outcomes. The reported failures mean several are not yet reliably achieved.

## Exact checklist catalog

The current fixed checklist is `backend/app/nda_checklist.json`.
The IDs are not a consecutive sequence from 1 to 17.
They correspond to the source hypothesis identifiers used in the project.
Do not renumber IDs casually, because stored findings and retry actions refer to them.

| ID | Display label | What the statement asks |
| --- | --- | --- |
| `nda-1` | Identification of confidential information | Whether all confidential information must be expressly identified. |
| `nda-2` | Technical information only | Whether confidential information includes only technical information. |
| `nda-3` | Verbal disclosures | Whether verbally conveyed information may be confidential. |
| `nda-4` | Permitted use | Whether use is restricted to the stated purpose. |
| `nda-5` | Sharing with employees | Whether some employee sharing is permitted. |
| `nda-7` | Sharing with advisers or third parties | Whether some sharing with advisers or other third parties is permitted. |
| `nda-8` | Notice before legally required disclosure | Whether notice is required before legally compelled disclosure. |
| `nda-10` | Confidentiality of the agreement itself | Whether the fact of the agreement or negotiations must be kept confidential. |
| `nda-11` | Reverse engineering | Whether reverse engineering certain objects is restricted. |
| `nda-12` | Independent development | Whether independently developing similar information is permitted. |
| `nda-13` | Information from third parties | Whether similar information may be acquired from a third party. |
| `nda-15` | Rights to confidential information | Whether the agreement grants no rights in confidential information. |
| `nda-16` | Return or destruction at termination | Whether some information must be returned or destroyed at termination. |
| `nda-17` | Making copies | Whether copies may be made in some circumstances. |
| `nda-18` | Non-solicitation | Whether solicitation of some representatives is restricted. |
| `nda-19` | Obligations after termination | Whether some obligations may survive termination. |
| `nda-20` | Retention after return or destruction | Whether some confidential information may be retained afterward. |

The labels above are short UI titles.
The model checks the exact `statement` field in the JSON.
An Entailment verdict relates to that statement's wording and direction.
For example, entitlement to share and a prohibition on disclosure are different hypotheses.
Do not infer that an Entailment result means the agreement is favorable.
Do not infer that a Contradiction result means the whole agreement contains an internal conflict.
NotMentioned means the model predicted insufficient mention for the supplied hypothesis.
The frontend currently renames these labels when creating a finding.
Changing the visible count to 7–8 should not change the source dataset or benchmark.
If only a subset is run, label the rest as not checked, not as NotMentioned.
Quick explicitly runs eight checks; Full runs all 17.
Preserve previously saved 17-item reviews.

## Feature-by-feature implementation inventory

### Dashboard and navigation

- `frontend/src/pages/DashboardPage.tsx` provides the dashboard.
- Its main NDA card links to `/review/nda` when the development loopback check passes.
- Otherwise, that card links to the sample NDA.
- The other cards link to terms, offer letters, freelance agreements and offer comparison.
- The dashboard conditionally shows My Reviews when local NDA review is available.
- `frontend/src/components/ProductNav.tsx` provides the collapsible left rail on product pages using it.
- The rail starts collapsed to 56 pixels.
- Expanding it changes body left padding to 192 pixels.
- Collapsing it restores 56 pixels.
- Its effect removes body padding when unmounted.
- The rail contains dashboard, terms, offer letters, freelance, compare and research.
- Local routes additionally expose My Reviews, History and Analytics.
- A top-header button links to the upload flow.
- `AppHeader.tsx` uses ProductNav on earlier app pages.
- `ReviewWorkspace.tsx` uses ProductNav for review pages.
- The original marketing landing page has a separate navbar.
- Navigation state is local component state and is not a persistent preference.
- Inspect route transitions and body padding when diagnosing scrolling or overlap.
- The screenshot complaint was on the review page, with the sidebar visible.
- There is no documented browser-level regression test for the latest sidebar.

### NDA upload and progress

- The upload label is `Upload an NDA PDF`.
- The input accepts `.pdf` and `application/pdf`.
- The frontend checks for an empty file and a 15 MB limit.
- The page warns that the checklist targets confidentiality agreements.
- It points users with offer letters toward the Offer Letters page.
- The checklist is fetched before the file is posted.
- A generic filename is sent for the NDA upload.
- Coverage is fetched after upload.
- The review component appears before every check has completed.
- A progress element uses the number of completed checks as its value.
- A text status displays the current check name.
- Each check is requested in sequence.
- An individual HTTP failure becomes a failed finding rather than aborting the whole loop.
- Individual failed checks can be retried after the current work completes.
- A measured local estimate appears for supported cases, then adapts to successful checks.
- The status shows elapsed time and an estimated range; the QA report records measured per-check timings.
- Stop waits for the current check; Resume runs remaining checks using the same upload.
- Some workspace actions are disabled while `busy` is true.
- The chatbot was recently changed to operate independently of that flag.
- The user reports slow and apparently stuck behavior after five checks.
- Their exact screenshot alone does not establish a backend deadlock.
- Check the API request state and backend process before diagnosing it.

### Findings and labels

- `ReviewWorkspace.tsx` defines the display status catalog.
- `supported` is used by some sample content.
- `conflict` is used by some sample content.
- `possible_support` is a live evidence-bearing candidate status.
- `possible_conflict` is a live evidence-bearing candidate status.
- `needs_evidence` means the current UI cannot show a sufficiently verified quote.
- `relevant_passage` is used for pattern-based non-NDA modes.
- `not_found` is used when a search or model did not surface a result.
- `failed` represents an operation that failed.
- Each displayed status has a text label and icon.
- Filter counts are derived from current findings.
- The result card can show a quote.
- The result card can open its source.
- The result card can request a simplified explanation.
- The result card can add or remove a suggested question.
- Some NDA statuses expose Double-check.
- Failed NDA checks expose Retry.
- The user's last request asks to reduce the number of visible options.
- Removing an action without preserving its underlying job needs a product decision.
- Renaming a status cannot recover a raw verdict that was never stored.
- An older `needs_evidence` snapshot cannot always be converted to a specific NLI label.
- A failed check cannot be treated as NotMentioned.
- An unprocessed check cannot be treated as NotMentioned.

### Key facts

- Key facts are generated on demand.
- `GET /nda-review/{doc_id}/facts` reads the PDF.
- `nda_inspection.py` recognizes explicit parties, effective date, governing law, notice and payment.
- It also returns a duration field from the NDA comparison extractor.
- Extraction relies on narrow patterns and can return no value.
- Several competing values can produce an ambiguity note.
- A found value has a citation when extractable.
- This is a convenience extraction feature, not a model benchmark.
- Open the source before treating a value as complete.
- Some layouts, scanned pages and missing attachments can hide values.
- Key facts and the chatbot have separate operation states.

### Plain-language explanations

- `ClauseExplanation.tsx` exposes Simple words for cited findings.
- A live PDF quote may be sent to `/nda-review/{doc_id}/explain`.
- The backend checks that the quote occurs on the claimed PDF page.
- Groq is prompted to preserve conditions, names and numbers.
- The implementation compares the set of numbers in source and explanation.
- Matching numbers do not prove all conditions or legal meaning were preserved.
- When provider generation fails, simple local phrase substitutions may be used.
- Sample and browser-only text paths also use local substitutions.
- The original quote stays available in the finding card.
- Glossary terms are defined statically in `GlossaryText.tsx`.
- Tooltips support pointer and keyboard interaction in the component.
- A paraphrase should never be presented as legal advice.

### Chatbot input and output

- `DocumentChat.tsx` renders the conversation panel.
- It keeps one request in flight for that mounted chat component.
- The composer allows a maximum question length of 600 characters.
- Empty questions are not sent.
- Its initial suggestions mention payment deadlines and notice.
- A user can choose an existing citation as the selected source.
- The Explain this passage button submits a question about that selected source.
- A checkbox can include the selected source with a typed question.
- Each response has a `kind`, answer text and citations.
- A `draft_answer` represents a Groq answer with selected source IDs.
- A `related` response supplies passages when a reliable answer was not produced.
- A `not_found` response represents no answer found in the searched text.
- Source buttons call the shared `onSource` handler.
- In the PDF workspace, that handler opens the source modal.
- The modal shows the quote and page.
- The PDF viewer uses a yellow/amber overlay for a known `bbox`.
- The popup explicitly notes when an exact highlight could not be located.
- The chat currently keeps messages only in browser component state.
- The current chat is not persisted in saved NDA snapshots.
- The client sends the previous three question/answer pairs at most.
- The server bounds history to the last six turns.
- Groq receives the question and retrieved excerpts for answer generation.
- Groq may also receive recent conversation for query rewriting and answering.
- A previously generated assistant answer is not authoritative document evidence.
- The user wants a multipurpose chatbot within the document workflow.
- The current implementation remains limited to indexed local NDA review documents.
- The user reported the chat composer became inaccessible after a response.
- Long messages, selected source state and sticky positioning are important reproduction cases.
- A stubbed Python test is not equivalent to an actual browser/Groq test.

### NDA revision comparison

- `RevisionUpload.tsx` lets the user choose a revised PDF.
- The backend reads the original and revised PDFs.
- It extracts specific duration, start and schedule fields.
- It can also display explicit parties, date, governing law, notice and payment facts.
- Each side can link to a source page where available.
- A row is marked Needs review if either side lacks a reliable value or contains a note.
- Different explicit values are marked Changed.
- Matching explicit values are marked Unchanged.
- This comparison does not check all 17 hypotheses against both PDFs.
- It is not a word-level or clause-aligned diff.
- A previously discussed full checklist comparison remains unfinished.
- The source viewer can switch between original and revised files.

### Offer-letter review

- This mode is under `/review/offer`.
- It reads selected PDF bytes in the browser using PDF.js.
- It accepts a non-empty PDF of up to 15 MB.
- The shared reader limits PDFs to 40 pages.
- It reports pages with little or no extractable text.
- It has a fictional Northfield Studio sample.
- Its nine topic checks use patterns rather than NLI verdicts.
- Topics include fixed pay and total package.
- They include bonuses and variable pay.
- They include acceptance deadline and start/location.
- They include pre-employment conditions.
- They include probation, notice and repayment.
- Some source passages may be missed or returned without a precise box.
- The page is marked Demo, not evaluated.
- The user can add findings to an editable HR question list.
- They can print or save a report through the browser.
- The narrow promise checker currently handles gross base pay and probation.
- Salary comparison requires a clear currency and period.
- Probation comparison requires compatible duration units.
- Ambiguous values and conditions should remain unverified.
- The offer mode does not currently use the Model 3 or hybrid chatbot path.

### Offer comparison

- `/compare` accepts two browser-side PDF inputs.
- It also offers two fictional sample documents.
- It reviews both using the same offer topic patterns.
- Each row shows the relevant text for each offer when found.
- Exact normalized extracted wording can be labeled matching.
- Different extracted wording can be labeled different.
- Missing wording on either side is labeled needs review.
- Filters narrow the displayed rows.
- Source buttons open the corresponding page in the selected PDF viewer.
- This comparison preserves original currencies, periods and stated conditions.
- It does not perform currency conversions.
- It does not compute a legal recommendation.
- It does not establish that unseen wording matches across the two files.

### Freelance agreement review

- This mode is under `/review/freelance`.
- It shares the browser-side PDF reader with offer review.
- The fictional example is `sample-freelance-agreement.pdf`.
- Its checklist includes fees and deposits.
- It includes invoice timing and payment triggers.
- It includes late payments and work pauses.
- It includes scope, revisions and acceptance.
- It includes ownership and reusable material rights.
- It includes termination and responsibility for claims.
- These are pattern matches with source passages.
- A user can select findings and edit questions for the client.
- The shared workspace can assemble and copy an email draft.
- The application does not send that email.
- The page is marked Demo, not evaluated.
- This mode does not currently run the Model 3 checklist.

### Terms reader

- This mode is under `/review/terms`.
- Input is pasted text.
- The current limit is 80,000 characters.
- A bare URL is rejected because the tool expects copied text.
- The reader does not perform server-side URL fetching.
- Its sample is fictional subscription language.
- It identifies potentially relevant passages through patterns.
- It may return up to two non-overlapping citations per topic.
- Source text is displayed in a text viewer with the selected range.
- The output is labeled relevant wording or not found.
- The view records a review date in the current session.
- A note explains that product terms may change.
- The document is not automatically rechecked later.
- The mode is not covered by the ContractNLI accuracy result.

### Export and deletion

- ReviewWorkspace builds a printable snapshot of the visible review data.
- It includes finding summaries and source quotations, not the full original PDF.
- The browser print dialog can save the report as PDF.
- The exported copy is outside the backend's delete operation.
- Pasted terms and browser-only PDF review state are held in the browser tab.
- Locally stored custom rules can survive closing the current review.
- Saved NDA review snapshots use the local backend database.
- Deleting a backend document also targets the associated index and history rows.
- The interface asks for confirmation before deletion.
- A failed deletion can be retried.
- Deletion does not revoke a copied question or a previously downloaded report.
- Provider-side records are governed outside this local deletion feature.

## Troubleshooting guide

### Port conflict

Typical symptom:

```text
WinError 10013: An attempt was made to access a socket in a way forbidden by its access permissions
```

What was observed:

- Ports 8000 and 8001 were unavailable during this conversation.
- A previous assistant-started backend later occupied 8765.
- A second Uvicorn process could not bind to the same address and port.
- The owner was identified with `netstat` and process inspection.
- The user asked to run backend commands themselves.
- Do not assume every 10013 error means a running EdgeLegal process.
- Windows reservations and address binding can also matter.
- Confirm the actual owning process before suggesting termination.
- A frontend pointing at 8765 needs a backend responding on 8765.
- A frontend environment override can point elsewhere.
- A frontend reload is not always enough after changing Vite environment variables.

### Backend does not respond

- Open the browser's network panel and identify the failing URL.
- Check `/health` on the configured API base.
- A health response does not prove Model 3 has loaded.
- Check whether local NDA review is explicitly enabled.
- Check whether the host and origin satisfy loopback guards.
- Check whether the backend process was restarted after Python edits.
- Check the server console for startup or import errors.
- The user's `backend/venv` was tied to a Windows Python 3.11 installation during the earlier session.
- A different machine may need a freshly created compatible virtual environment.
- Do not print the contents of `.env` while debugging.
- Do not expose document text in diagnostic output.

### Review appears stuck

- Identify the current check and the last completed check.
- Inspect the individual request in the browser network panel.
- Measure whether the request eventually resolves.
- Determine whether the model is loading, tokenizing or running inference.
- Check CPU and memory pressure without assuming a GPU is present.
- Model 3 defaults to CPU FP32 when CUDA is unavailable.
- The locked benchmark used CUDA FP16.
- The frontend waits for each result before sending the next check.
- Elapsed review time and a slow-check message are shown; a hung request still needs recovery.
- A `429` can represent a review lock already being held.
- Returning a timeout does not necessarily cancel model execution.
- A robust fix must account for a request finishing after navigation or retry.
- Do not run multiple giant model copies to guess at a speedup.
- Benchmark any batching or caching change before claiming improvement.

### Chat does not answer

- Check that a document was uploaded and indexed successfully.
- Confirm this is the live NDA workspace, which currently mounts the chat.
- Check the request path `/nda-review/{doc_id}/ask`.
- Check the question length and optional selected page/quote.
- Confirm the backend process loaded the latest code.
- Check whether the response is an error, `not_found`, `related` or `draft_answer`.
- An empty retrieval result should not fabricate an answer.
- A Groq failure may return related passages rather than an answer.
- A source ID from Groq must correspond to an allowed candidate.
- A matching source string does not independently validate the generated answer.
- Check whether chat appears blocked by a separate request or the global chat lock.
- Test a second question after a successful first answer.
- Test a conversation long enough to reach the panel's scroll limit.
- Verify the composer remains reachable on both desktop and mobile.

### Source highlight does not appear

- Confirm the source button returned a citation for the correct document.
- Check the page number and quote text.
- Check whether `bbox` is present in the API response.
- A missing `bbox` is an explicit uncertainty, not a reason to invent coordinates.
- The modal should still show the quote and page when `bbox` is absent.
- PDF text extraction and visual text order can differ on complex layouts.
- Multi-column layouts and scanned pages need particular care.
- Source windows spanning pages are split into page-specific Model 3 citations.
- Large paragraph bounding boxes can cover more than one line.
- Multiple identical occurrences can make an exact location ambiguous.
- Verify zoom coordinates remain aligned with the rendered scale.
- Verify that closing the popup returns keyboard focus appropriately.

### Questions seem not to work

- Add question selects or creates a draft in Questions to ask.
- The button text changes to Remove question after selection.
- The editable question section may be far below the clicked card.
- The user may interpret a hidden update as a nonfunctional button.
- The exact reported behavior still needs reproduction.
- Check state when filters hide the selected finding.
- Check state when a review is saved and reopened.
- Check clipboard failure messages separately from selection.
- Do not lose edited questions during navigation or a label migration.

## Product and research decision history

The user initially wanted the website to be more commercially interesting.
Offer letters and product terms were examples of documents users might need to understand.
Earlier AI strategy documents proposed different possible target audiences.
Those proposals were not a confirmed decision to focus exclusively on one market.
The product should continue to support the broader document use cases discussed.
The user specifically asked how EdgeLegal differs from sending a document to ChatGPT.
Potential differentiators discussed were reusable workflows, source navigation, structured comparisons and privacy choices.
Those claims are not validated customer demand or a guarantee that a general model cannot perform similar work.
The user asked for detailed materials they could provide to other AIs.
The user later supplied an implementation feature specification.
The website work proceeded in several increments.
Those increments created features but did not produce a coherent final user experience.
The user repeatedly asked for the next feature and became frustrated by repetition.
They later asked what was left and were told about product-first navigation, NDA comparison and review history.
The user supplied the Model 3 integration handoff ZIP.
The ZIP checkpoint matched the existing project checkpoint.
The ZIP prediction export matched the existing saved prediction artifact.
The architecture/runner copies in the ZIP differed from the manifest's historical source hashes.
The actual checkpoint was then connected to the local website.
The website review uses the full-document model when auto selection finds its checkpoint.
The user then encountered local port conflicts.
The default frontend API address was changed to port 8765 in this session.
The user asked for control over starting the backend themselves.
The user asked for real documents to try, so four public SEC filing texts were rendered as PDFs.
The user then requested a dashboard redesign and a foldable sidebar.
The user requested a context-aware hybrid-RAG chatbot with Groq and yellow source highlights.
They approved an integrated chat panel before implementation.
They then reported the controls were inaccessible and the document was too small.
A larger PDF modal and wider chat were implemented, but complete live browser verification was not done.
The user subsequently reported the review remained slow and the workspace felt stuck.
The user specifically requested the original NLI labels and fewer visible options.
Those latest complaints are not resolved by this documentation update.

## Research provenance in more detail

- Dataset used for the central NLI experiments: ContractNLI.
- Document type in the benchmark: NDAs.
- Fixed hypothesis count used in the product checklist: 17.
- Model label order: Contradiction, Entailment, NotMentioned.
- Previous document-model development cohort: 1,037 pairs from 61 contracts.
- Previous model development correct: 893/1,037.
- Previous model development accuracy: 86.11%.
- Previous matched test cohort: 1,751 pairs from 103 contracts.
- Previous model matched test correct: 1,560/1,751.
- Previous model matched test accuracy: 89.09%.
- Model 3 training cohort: 7,191 pairs from 423 contracts.
- Model 3 seed: 2026.
- Model 3 overlap setting: 192 tokens.
- Model 3 maximum input-pair size: 512 tokens.
- Model 3 selection epoch: 3.
- Model 3 development correct: 928/1,037.
- Model 3 development accuracy: 89.49%.
- Model 3 development macro F1: 0.8427.
- Model 3 matched test correct: 1,590/1,751.
- Model 3 matched test accuracy: 90.81%.
- Matched accuracy difference reported: +1.71 percentage points.
- Reported 95% paired contract-bootstrap interval: +0.57 to +2.86 points.
- Model 3 full official test cohort: 2,091 pairs from 123 contracts.
- Model 3 full official test correct: 1,883/2,091.
- Model 3 full official test accuracy: 90.05%.
- Model 3 full official test macro F1: 0.8573.
- Full-split contradiction recall numerator: 168.
- Full-split contradiction recall denominator: 220.
- Full-split entailment recall numerator: 917.
- Full-split entailment recall denominator: 968.
- Full-split NotMentioned recall numerator: 798.
- Full-split NotMentioned recall denominator: 903.
- The benchmark had been inspected in earlier diagnostics.
- The checkpoint was selected on development before the final test run.
- The full split and matched 1,751-case results answer different questions.
- The result does not measure user experience or end-to-end upload reliability.
- The result does not establish performance on offer letters or service contracts.
- The result does not validate the current chatbot's factual accuracy.
- The result does not establish reliable source highlighting on arbitrary PDFs.
- The checkpoint and saved prediction hashes were compared with the manifest.
- The integration adapter still needs parity testing against saved benchmark predictions.

## Source and artifact map

### Frontend entry points

- `frontend/src/main.tsx` starts the frontend application.
- `frontend/src/App.tsx` owns routes and route-level access checks.
- `frontend/src/pages/LandingPage.tsx` composes the original marketing page.
- `frontend/src/pages/DashboardPage.tsx` exposes product tools.
- `frontend/src/pages/AppPage.tsx` is the older single-statement analysis page.
- `frontend/src/pages/NdaReviewPage.tsx` owns live NDA upload and checklist state.
- `frontend/src/pages/SampleReviewPage.tsx` loads the fictional NDA sample.
- `frontend/src/pages/TermsReaderPage.tsx` owns the pasted-text workflow.
- `frontend/src/pages/OfferReviewPage.tsx` configures the offer workspace.
- `frontend/src/pages/FreelanceReviewPage.tsx` configures the freelance workspace.
- `frontend/src/pages/OfferComparisonPage.tsx` owns the two-offer workflow.
- `frontend/src/pages/SavedReviewsPage.tsx` lists and reopens local NDA reviews.
- `frontend/src/pages/HistoryPage.tsx` presents older analysis history.
- `frontend/src/pages/AnalyticsPage.tsx` presents stored analysis analytics.
- `frontend/src/pages/ResearchPage.tsx` presents research information.
- `frontend/src/pages/PrivacyDataPage.tsx` explains processing and deletion.

### Frontend shared components

- `frontend/src/components/ProductNav.tsx` implements the product sidebar/header.
- `frontend/src/components/AppHeader.tsx` wraps ProductNav for older app pages.
- `frontend/src/components/ReviewWorkspace.tsx` renders shared review UI.
- `frontend/src/components/NdaWorkspace.tsx` adds custom-rule workflows.
- `frontend/src/components/NdaDocumentTools.tsx` contains facts, legacy ask and delete controls.
- `frontend/src/components/DocumentChat.tsx` renders the newer conversation panel.
- `frontend/src/components/PDFViewer.tsx` renders pages and source overlays.
- `frontend/src/components/TextSourceViewer.tsx` renders highlighted pasted text.
- `frontend/src/components/ClauseExplanation.tsx` handles simplified wording.
- `frontend/src/components/GlossaryText.tsx` supplies static term definitions.
- `frontend/src/components/RevisionUpload.tsx` handles a revised NDA input.
- `frontend/src/components/RevisionComparison.tsx` displays extracted NDA revision fields.
- `frontend/src/components/OfferComparison.tsx` displays offer wording comparisons.
- `frontend/src/components/PdfChecklistWorkspace.tsx` supplies shared browser-PDF review UI.
- `frontend/src/components/PrintableReview.tsx` renders the print snapshot.
- `frontend/src/components/PrintableReview.css` applies print styling.
- `frontend/src/components/UploadPanel.tsx` is used by the older `/app` path.
- `frontend/src/components/ReportPanel.tsx` shows the older single-check result.

### Frontend libraries

- `frontend/src/lib/api.ts` defines the API base and error helper.
- `frontend/src/lib/ndaReview.ts` runs checklist, custom and wider requests.
- `frontend/src/lib/ndaTools.ts` defines NDA tool request and response helpers.
- `frontend/src/lib/savedNdaReviews.ts` accesses saved snapshots and PDFs.
- `frontend/src/lib/reviewSource.ts` shares the source-opening callback.
- `frontend/src/lib/pdfChecklist.ts` extracts and matches browser-side PDF passages.
- `frontend/src/lib/offerReview.ts` defines offer-letter topics.
- `frontend/src/lib/offerPromise.ts` checks the narrow promised-figure cases.
- `frontend/src/lib/freelanceReview.ts` defines freelance topics.
- `frontend/src/lib/termsReview.ts` handles pasted terms matching.
- `frontend/src/types.ts` defines report response and citation types.

### Backend entry points

- `backend/app/main.py` creates the FastAPI app and general routes.
- `backend/app/schemas.py` defines general response objects.
- `backend/app/nda_review.py` owns NDA product routes and operation locks.
- `backend/app/nda_checklist.json` stores the fixed NDA check definitions.
- `backend/app/nda_inspection.py` handles facts, chat, wider search and explanations.
- `backend/app/nda_comparison.py` extracts narrow NDA revision fields.
- `backend/app/nda_delete.py` deletes local document records and index data.
- `backend/app/saved_nda_reviews.py` validates and saves snapshots.
- `backend/app/history_db.py` manages SQLite tables and queries.
- `backend/app/agent/live_service.py` connects indexing and live inference.
- `backend/app/triage_model/model3/model3_infer.py` loads and runs Model 3.
- `backend/app/triage_model/model3/train_document_v2.py` supplies its architecture.
- `backend/app/parsing/clause_parser.py` structures extracted page text.
- `backend/app/embeddings/embedder.py` supplies BGE embeddings.
- `backend/app/vectorstore/chroma_client.py` stores and queries clause embeddings.
- `backend/app/vectorstore/bm25.py` ranks lexical hits.
- `backend/app/llm/groq_client.py` wraps Groq provider access.
- `backend/app/logging_config.py` configures logging and private-check suppression.
- `backend/requirements.txt` declares backend dependencies.

### Research and records

- `researchpaper_claude/paper_draft.md` is the research manuscript draft.
- `docs/EdgeLegal_Progress.md` is the dated research decision record.
- `docs/EdgeLegal_Project_Guide.md` records earlier scope and research plans.
- `docs/EdgeLegal_Documentation.md` describes an older implementation state.
- `results/document-nli-model3/MODEL3_RESULTS.md` summarizes Model 3.
- `results/document-nli-model3/final/model3-seed2026-stride192/manifest.json` records the run.
- `results/document-nli-model3/final/model3-seed2026-stride192/summary.md` records aggregate metrics.
- `results/document-nli-model3/final/model3-seed2026-stride192/test_predictions.json` contains saved predictions.
- `results/document-nli-model3/final/model3-seed2026-stride192/paired_comparison.json` contains the matched comparison.
- `kaggle_training/model3/` contains project training and benchmark utilities.
- `real_documents/SOURCES.txt` gives the public filing links for test PDFs.
- `backend/.env.example` documents configuration placeholders.
- `backend/.env` contains local settings and may contain credentials.

## Practical acceptance scenarios

### Scenario A: open and navigate the workspace

1. Open the dashboard at `/dashboard`.
2. Expand the in-page navigation rail.
3. Navigate to Terms, Offer Letters and back to Dashboard.
4. Navigate to History on a local development instance.
5. Confirm the navigation remains available.
6. Confirm Upload document remains available.
7. Collapse the rail and check content width.
8. Repeat at a narrow viewport.
9. Verify focus and labels for icon-only buttons.
10. Check that horizontal overflow is intentional where needed.

### Scenario B: upload the correct document type

1. Start from the dashboard.
2. Choose NDA for a confidentiality agreement.
3. Choose Offer Letters for an employment offer.
4. Check that the selected workflow is clear before upload.
5. Choose a readable, synthetic or public test PDF.
6. Confirm the filename and upload status are understandable.
7. Confirm failures explain whether the problem is file, server or model availability.
8. Confirm a scanned page is not represented as successfully analyzed text.
9. Confirm referenced but absent attachments are not treated as present.
10. Confirm the user can return to the dashboard without losing unrelated saved data.

### Scenario C: long NDA review

1. Use a local backend with Model 3 available.
2. Record the time the PDF upload begins.
3. Record the time indexing finishes.
4. Record when the first check begins.
5. Record when the first check completes.
6. Record per-check time for several subsequent checks.
7. Observe whether a current request remains active or has failed.
8. Inspect completed cards while the next check is running.
9. Check that the user can reach the chat during the run.
10. Test navigation or cancellation without creating duplicate or inconsistent results.
11. If a check fails, confirm later checks can continue.
12. If a retry is offered, confirm it targets the intended checklist item.
13. Confirm the user sees an appropriate explanation for a long operation.
14. Do not derive ETA without measuring enough representative cases.
15. Record CPU/GPU context with any performance result.

### Scenario D: finding and source

1. Use a document with a known quoted passage.
2. Open its finding source.
3. Confirm the PDF popup opens.
4. Confirm the displayed source page number.
5. Confirm the source quote is readable.
6. Confirm a yellow highlight when a unique bound exists.
7. Zoom in and check highlight alignment.
8. Move between pages and return.
9. Close the popup with its close control.
10. Close the popup with Escape.
11. Check keyboard focus after closing.
12. Repeat with an ambiguous or missing bounding box.
13. Confirm the fallback makes the missing location clear.
14. Confirm the UI does not falsely highlight a different passage.
15. Repeat with a quote spanning multiple PDF lines or pages.

### Scenario E: chatbot conversation

1. Open a document that has been indexed by the local backend.
2. Ask a question with clear supporting text.
3. Confirm a response appears or an actionable error is shown.
4. Open each source link and inspect the cited wording.
5. Ask a follow-up that depends on the previous question.
6. Check the retrieval query resolves the intended context.
7. Ask for a deadline that the document does not state.
8. Confirm the answer does not invent a date.
9. Trigger a provider failure in an isolated test.
10. Confirm a fallback is labeled as related text where applicable.
11. Select an existing source and ask for an explanation.
12. Reject an invented source quote in the request.
13. Ask enough questions to grow the conversation beyond the panel height.
14. Confirm the composer and prior messages remain accessible.
15. Confirm the surrounding page still scrolls.
16. Confirm no chat excerpt is written to application logs.
17. Test while the checklist is still running.
18. Test behavior if the document is deleted or the page is closed.
19. Verify the chatbot does not silently switch to another document.
20. Clearly report whether the test used a real Groq request or a stub.

### Scenario F: saved and legacy data

1. Save a completed NDA review in an isolated database.
2. Edit one of its questions.
3. Reopen it and verify the edited text.
4. Reopen its PDF and one citation.
5. Load a snapshot created before any new verdict field exists.
6. Check that old statuses remain readable.
7. Check that unknown raw verdicts stay unknown.
8. Open the old single-check History route.
9. Verify old report JSON without a `model` field still renders.
10. Delete the synthetic document and retry deletion.
11. Confirm no unrelated saved review was removed.
12. Keep benchmark artifacts outside the test mutation path.

## Configuration inventory

| Setting | Current role |
| --- | --- |
| `VITE_API_URL` | Optional frontend API base, read by Vite. |
| `EDGELEGAL_ENABLE_LOCAL_NDA_REVIEW` | Enables the guarded local document APIs when set to `1`. |
| `EDGELEGAL_REVIEW_ENGINE` | Selects auto, model3 or legacy live verdict behavior. |
| `EDGELEGAL_MODEL3_CHECKPOINT` | Optional Model 3 checkpoint path override. |
| `EDGELEGAL_UPLOAD_DIR` | Optional backend PDF upload directory override. |
| `EDGELEGAL_CHROMA_DIR` | Optional live Chroma directory override. |
| `EDGELEGAL_HISTORY_DB` | Optional SQLite history database path override. |
| `GROQ_API_KEYS` | Comma-separated provider credentials. Never record actual values in a handoff. |
| `GROQ_MODEL` | Groq model name used by the provider client. |
| `LLM_PROVIDER` | Provider selection used in parts of the older evaluation/research pipeline. |
| `EDGELEGAL_AGENTIC_RAG` | Optional older reference-review path flag. |
| `EDGELEGAL_RETRIEVAL_MODE` | Older live retrieval selection such as BGE or BM25. |
| `EDGELEGAL_DOCUMENT_CHECKPOINT` | Older document-review checkpoint option. |
| `EDGELEGAL_DOCUMENT_THRESHOLD` | Threshold used with the older document checkpoint route. |

Check source code for exact precedence before setting multiple engine flags together.
Do not put secrets into frontend environment variables.
Do not assume an environment variable change reaches an already running process.
Keep the website's local-development guard in mind when testing a production build.

## Current handoff boundaries

This document records the code and conversation state on 30 November 2026.
It was expanded because the user explicitly requested more than 500 lines.
The additional length is intended to make implementation and verification details portable.
It is still a snapshot, so later code changes can make individual details stale.
The next AI should compare it with source before editing.
It should not treat the user's reported UI failures as hypothetical.
It should not state those failures are fixed without reproducing and testing the correction.
It should not claim live model performance is the same as the offline benchmark without parity evidence.
It should not claim all document types use Model 3 or the same chatbot.
It should not delete, overwrite or reset unrelated user work.
It should focus first on the user's latest requested product outcome.
