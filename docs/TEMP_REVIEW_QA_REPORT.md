# NDA review and full-site QA report

## Scope and log

This temporary report tracks the eight-check Quick review, the existing 17-check Full review, the loading experience, and browser QA of the product routes. The reviewed checkout is EdgeLegal_CodeBase. Each test entry records the route, fixture, viewport, execution mode, and observed result. Checkpoint benchmarks run in an isolated process with disposable storage.

### Implementation started

- Created this report before changing the application.
- Planned the initial benchmark against the bundled NDA and the public Actuate/Open Text NDA using the actual Model 3 checkpoint. Browser simulations and real service results will be recorded in separate entries.
 
### First implementation pass
 
- Extended the checklist API with Quick check IDs and Model 3 engine, device, and load state. Added exact ID-set validation for each mode and exposed the profile on saved snapshots.
- Added scope controls, elapsed and slow-check feedback, sequential progress, Stop and Resume, completion counts, and the existing per-finding retry path. Saved list, detail, and print labels now include the profile.
- The first isolated benchmark reached the real Model 3 CPU path with PyTorch 2.14.0+cpu and 10 inference threads. The two-page bundled NDA (3,364 bytes) uploaded and indexed in 9.229 seconds from a cold process. Inference timings are still being collected.
- The app's configured backend did not accept a connection at 127.0.0.1:8765 on the first check. The browser QA will exercise simulated API states separately and check the user-started backend again before reporting live results.

### Browser setup attempts

- Three preliminary harness runs encountered sandbox loopback denial, a cross-context connection timeout, and an incorrect Vite working directory. They did not evaluate product behavior. An authorized isolated Vite and browser run fixed the harness.

### Browser checks with the Vite project working directory

- `/review/sample-nda` · bundled NDA proof, zoom, keyboard and focus · 1400×850 · real frontend, bundled fixtures where applicable · FAIL — locator.focus: Timeout 6500ms exceeded. Call log:  - waiting for getByRole('button', { name: /View proof/ }).first() 

- `/review/terms` · fictional terms and selected wording · 1400×850 · real frontend, bundled fixtures where applicable · FAIL — locator.click: Timeout 6500ms exceeded. Call log:  - waiting for getByRole('button', { name: 'Read fictional example' }) 

- `/review/offer` · fictional offer and promise source · 1400×850 · real frontend, bundled fixtures where applicable · FAIL — locator.click: Timeout 6500ms exceeded. Call log:  - waiting for getByRole('button', { name: 'Open sample offer' }) 

- `/` · landing · 1400×850 · real frontend, bundled fixtures where applicable · PASS

- `/dashboard` · product nav and upload · 1400×850 · real frontend, bundled fixtures where applicable · PASS

- `/review/freelance` · fictional agreement, question editor and email draft · 1400×850 · real frontend, bundled fixtures where applicable · FAIL — locator.click: Timeout 6500ms exceeded. Call log:  - waiting for getByRole('button', { name: 'Open sample agreement' }) 

- `/review/sample-nda` · bundled NDA proof, zoom, keyboard and focus · 1400×850 · real frontend, bundled fixtures where applicable · FAIL — locator.waitFor: Timeout 6500ms exceeded. Call log:  - waiting for getByRole('dialog').locator('[data-testid="citation-highlight"], [class*="bg-yellow"]').first() to be visible 

- `/review/terms` · fictional terms and selected wording · 1400×850 · real frontend, bundled fixtures where applicable · PASS

- `/compare` · fictional A and B offers, filters and sources · 1400×850 · real frontend, bundled fixtures where applicable · FAIL — locator.click: Timeout 6500ms exceeded. Call log:  - waiting for getByRole('button', { name: 'Compare sample offers' }) 

- `/privacy` · privacy descriptions and sample navigation · 1400×850 · real frontend, bundled fixtures where applicable · FAIL — locator.waitFor: Timeout 6500ms exceeded. Call log:  - waiting for getByRole('heading', { name: 'Privacy & data' }) to be visible 

- `/review/offer` · fictional offer and promise source · 1400×850 · real frontend, bundled fixtures where applicable · FAIL — locator.click: Timeout 6500ms exceeded. Call log:  - waiting for getByRole('button', { name: 'Try a sample promise' }) 

- `/review/freelance` · fictional agreement, question editor and email draft · 1400×850 · real frontend, bundled fixtures where applicable · PASS

- `/compare` · fictional A and B offers, filters and sources · 1400×850 · real frontend, bundled fixtures where applicable · FAIL — locator.waitFor: Error: strict mode violation: getByRole('button', { name: 'Offer A' }) resolved to 12 elements: 1) <button type="button" aria-pressed="true" aria-label="View offer A source for Base salary and pay frequency, page 1" class="mt-1 inline-flex min-h-8 items-center gap-1 rounded text-xs font-semibold text-p

- `/research` · research route shell and dashboard link · 1400×850 · real frontend, bundled fixtures where applicable · FAIL — locator.waitFor: Timeout 6500ms exceeded. Call log:  - waiting for locator('h1') to be visible 

- `/privacy` · privacy descriptions and sample navigation · 1400×850 · real frontend, bundled fixtures where applicable · PASS

- `/research` · research route shell and dashboard link · 1400×850 · real frontend, bundled fixtures where applicable · FAIL — locator.waitFor: Timeout 6500ms exceeded. Call log:  - waiting for locator('h1') to be visible 

- `/` · landing · 390×844 · real frontend, bundled fixtures where applicable · FAIL — locator.waitFor: Timeout 6500ms exceeded. Call log:  - waiting for locator('main h1, h1').first() to be visible 

- `/` · landing · 390×844 · real frontend, bundled fixtures where applicable · PASS

- `/dashboard` · product nav and upload · 390×844 · real frontend, bundled fixtures where applicable · FAIL — expanded sidebar overflows viewport; document is 521px

- `/dashboard` · product nav and upload · 390×844 · real frontend, bundled fixtures where applicable · FAIL — locator.click: Timeout 6500ms exceeded. Call log:  - waiting for getByRole('button', { name: 'Expand navigation' }) 

- `/review/sample-nda` · bundled NDA proof, zoom, keyboard and focus · 390×844 · real frontend, bundled fixtures where applicable · FAIL — locator.waitFor: Timeout 6500ms exceeded. Call log:  - waiting for getByRole('dialog').locator('[data-testid="citation-highlight"], [class*="bg-yellow"]').first() to be visible 

- `/review/terms` · fictional terms and selected wording · 390×844 · real frontend, bundled fixtures where applicable · PASS

- `/review/sample-nda` · bundled NDA proof, zoom, keyboard and focus · 390×844 · real frontend, bundled fixtures where applicable · FAIL — locator.focus: Timeout 6500ms exceeded. Call log:  - waiting for getByRole('button', { name: /View proof/ }).first() 

- `/review/terms` · fictional terms and selected wording · 390×844 · real frontend, bundled fixtures where applicable · FAIL — locator.click: Timeout 6500ms exceeded. Call log:  - waiting for getByRole('button', { name: 'Read fictional example' }) 

- `/review/offer` · fictional offer and promise source · 390×844 · real frontend, bundled fixtures where applicable · FAIL — locator.click: Timeout 6500ms exceeded. Call log:  - waiting for getByRole('button', { name: 'Try a sample promise' }) 

- `/review/freelance` · fictional agreement, question editor and email draft · 390×844 · real frontend, bundled fixtures where applicable · PASS

- `/compare` · fictional A and B offers, filters and sources · 390×844 · real frontend, bundled fixtures where applicable · FAIL — locator.waitFor: Error: strict mode violation: getByRole('button', { name: 'Offer A' }) resolved to 12 elements: 1) <button type="button" aria-pressed="true" aria-label="View offer A source for Base salary and pay frequency, page 1" class="mt-1 inline-flex min-h-8 items-center gap-1 rounded text-xs font-semibold text-p

- `/privacy` · privacy descriptions and sample navigation · 390×844 · real frontend, bundled fixtures where applicable · PASS

- `/review/offer` · fictional offer and promise source · 390×844 · real frontend, bundled fixtures where applicable · FAIL — locator.click: Timeout 6500ms exceeded. Call log:  - waiting for getByRole('button', { name: 'Open sample offer' }) 

- `/research` · research route shell and dashboard link · 390×844 · real frontend, bundled fixtures where applicable · FAIL — locator.waitFor: Timeout 6500ms exceeded. Call log:  - waiting for locator('h1') to be visible 

- `/review/freelance` · fictional agreement, question editor and email draft · 390×844 · real frontend, bundled fixtures where applicable · FAIL — locator.click: Timeout 6500ms exceeded. Call log:  - waiting for getByRole('button', { name: 'Open sample agreement' }) 

- `/compare` · fictional A and B offers, filters and sources · 390×844 · real frontend, bundled fixtures where applicable · FAIL — locator.click: Timeout 6500ms exceeded. Call log:  - waiting for getByRole('button', { name: 'Compare sample offers' }) 

- `/privacy` · privacy descriptions and sample navigation · 390×844 · real frontend, bundled fixtures where applicable · FAIL — locator.waitFor: Timeout 6500ms exceeded. Call log:  - waiting for getByRole('heading', { name: 'Privacy & data' }) to be visible 

- `/research` · research route shell and dashboard link · 390×844 · real frontend, bundled fixtures where applicable · FAIL — locator.waitFor: Timeout 6500ms exceeded. Call log:  - waiting for locator('h1') to be visible 

### Browser retest after mobile navigation and PDF keyboard fixes

- `/` · landing · 1400×850 · real frontend, bundled fixtures where applicable · PASS

- `/dashboard` · product nav and upload · 1400×850 · real frontend, bundled fixtures where applicable · PASS

- `/review/sample-nda` · bundled NDA proof, zoom, keyboard and focus · 1400×850 · real frontend, bundled fixtures where applicable · PASS

- `/review/terms` · fictional terms and selected wording · 1400×850 · real frontend, bundled fixtures where applicable · PASS

- `/review/offer` · fictional offer and promise source · 1400×850 · real frontend, bundled fixtures where applicable · PASS

- `/review/freelance` · fictional agreement, question editor and email draft · 1400×850 · real frontend, bundled fixtures where applicable · PASS

- `/compare` · fictional A and B offers, filters and sources · 1400×850 · real frontend, bundled fixtures where applicable · PASS

- `/privacy` · privacy descriptions and sample navigation · 1400×850 · real frontend, bundled fixtures where applicable · PASS

- `/research` · research route and dashboard link with simulated metrics · 1400×850 · real frontend, bundled fixtures where applicable · PASS

- `/` · landing · 390×844 · real frontend, bundled fixtures where applicable · PASS

- `/dashboard` · product nav and upload · 390×844 · real frontend, bundled fixtures where applicable · PASS

- `/review/sample-nda` · bundled NDA proof, zoom, keyboard and focus · 390×844 · real frontend, bundled fixtures where applicable · PASS

- `/review/terms` · fictional terms and selected wording · 390×844 · real frontend, bundled fixtures where applicable · PASS

- `/review/offer` · fictional offer and promise source · 390×844 · real frontend, bundled fixtures where applicable · PASS

- `/review/freelance` · fictional agreement, question editor and email draft · 390×844 · real frontend, bundled fixtures where applicable · PASS

- `/compare` · fictional A and B offers, filters and sources · 390×844 · real frontend, bundled fixtures where applicable · PASS

- `/privacy` · privacy descriptions and sample navigation · 390×844 · real frontend, bundled fixtures where applicable · PASS

- `/research` · research route and dashboard link with simulated metrics · 390×844 · real frontend, bundled fixtures where applicable · PASS

### Browser checks with simulated API responses

- `/review/nda` · bundled NDA Quick, stages, stop, chat and resume · 1400×850 · simulated API and real browser · PASS — all group assertions met

- `/review/nda` · bundled NDA facts, custom rules, and revision · 1400×850 · simulated API and real browser · PASS — all group assertions met

- `/review/nda` · public NDA Full with simulated verdicts · 1400×850 · simulated API and real browser · PASS — all group assertions met

- `/reviews` · quick, full, and pre-profile saved snapshot list · 1400×850 · simulated API and real browser · PASS — all group assertions met

- `/reviews/:id` · quick save, source, edit and delete, and older full print · 1400×850 · simulated API and real browser · FAIL — locator.waitFor: Timeout 8000ms exceeded. Call log:  - waiting for getByText(/Full review · 17 checks · 4 pages/) to be visible 

- `/app` · single-statement Analyze with bundled NDA · 1400×850 · simulated API and real browser · FAIL — locator.fill: Timeout 8000ms exceeded. Call log:  - waiting for getByPlaceholder(/Requires 30 days notice/) 

- `/history` · one recorded analysis and source PDF · 1400×850 · simulated API and real browser · PASS — all group assertions met

- `/analytics` · one recorded analysis in report cards · 1400×850 · simulated API and real browser · PASS — all group assertions met

- `/review/nda` · bundled NDA Quick, stages, stop, chat and resume · 390×844 · simulated API and real browser · PASS — all group assertions met

- `/review/nda` · bundled NDA facts, custom rules, and revision · 390×844 · simulated API and real browser · PASS — all group assertions met

- `/review/nda` · public NDA Full with simulated verdicts · 390×844 · simulated API and real browser · PASS — all group assertions met

- `/reviews` · quick, full, and pre-profile saved snapshot list · 390×844 · simulated API and real browser · PASS — all group assertions met

- `/reviews/:id` · quick save, source, edit and delete, and older full print · 390×844 · simulated API and real browser · FAIL — locator.waitFor: Timeout 8000ms exceeded. Call log:  - waiting for getByText(/Full review · 17 checks · 4 pages/) to be visible 

- `/app` · single-statement Analyze with bundled NDA · 390×844 · simulated API and real browser · FAIL — locator.fill: Timeout 8000ms exceeded. Call log:  - waiting for getByPlaceholder(/Requires 30 days notice/) 

- `/history` · one recorded analysis and source PDF · 390×844 · simulated API and real browser · PASS — all group assertions met

- `/analytics` · one recorded analysis in report cards · 390×844 · simulated API and real browser · PASS — all group assertions met

### Browser retest with corrected saved coverage and Analyze tab steps

- `/review/nda` · bundled NDA Quick, stages, stop, chat and resume · 1400×850 · simulated API and real browser · PASS — all group assertions met

- `/review/nda` · bundled NDA facts, custom rules, and revision · 1400×850 · simulated API and real browser · PASS — all group assertions met

- `/review/nda` · public NDA Full with simulated verdicts · 1400×850 · simulated API and real browser · PASS — all group assertions met

- `/reviews` · quick, full, and pre-profile saved snapshot list · 1400×850 · simulated API and real browser · PASS — all group assertions met

- `/reviews/:id` · quick save, source, edit and delete, and older full print · 1400×850 · simulated API and real browser · PASS — all group assertions met

- `/app` · single-statement Analyze with bundled NDA · 1400×850 · simulated API and real browser · PASS — all group assertions met

- `/history` · one recorded analysis and source PDF · 1400×850 · simulated API and real browser · PASS — all group assertions met

- `/analytics` · one recorded analysis in report cards · 1400×850 · simulated API and real browser · PASS — all group assertions met

- `/review/nda` · bundled NDA Quick, stages, stop, chat and resume · 390×844 · simulated API and real browser · PASS — all group assertions met
 
### Benchmark A · Bundled sample, cold Quick
 
- Real isolated FastAPI requests. No browser viewport. Two pages and 3,364 PDF bytes, with 1,088 extracted characters measured before per-page trimming. The CPU process loaded the BGE embedder during upload and loaded the Model 3 checkpoint on the first check.
- Upload and indexing took 9.229 s. The first result arrived 36.959 s after upload started, including a 27.694 s first check. All eight requests returned HTTP 200. Total time was 63.045 s.
- A successful HTTP request is a completed check, including a result of NotMentioned. The timings do not evaluate agreement quality.
 
### Browser fixes and retests
 
- Mobile sidebar · Dashboard at 390×844 · Real frontend. The original expanded sidebar squeezed the page and produced a 521 px document. Under 768 px the sidebar now expands over the left edge while the workspace keeps its 56 px inset. The upload icon keeps its accessible name on narrow screens. Dashboard overflow and the upload link passed at 390×844 and 1400×850.
- PDF keyboard access · Sample NDA at both widths · Real frontend and bundled fixture. The popup returns focus to its opener on Escape or Close and reopening View PDF preserves the selected source. The keyboard and zoom retest passed. The first automation locator expected a yellow class name, but the overlay uses an amber class. The corrected locator verifies the actual highlight.
- Document chat · Quick review at both widths · Simulated replies. The toolbar's Ask the document action now focuses the same conversation used by the main chat, with one composer and transcript. The transcript scrolls independently on desktop. Draft text typed while a reply is pending is preserved. The desktop and mobile Quick workflow passed while the third check was held.
- NDA review progression · Both widths · Simulated check delays and one HTTP 503. Verified uploading, preparing, slow feedback at 2/8, finishing the in-flight check after Stop, stopped at 3/8 with no fourth request, Resume without upload, 8/8 with one failure, Retry to 8/8 successful, and Quick save. Full sent the original 17 IDs in order and saved.
- Test setup · Initial headless runs were blocked by the Windows sandbox or a Vite working-directory mismatch. The authorized isolated Vite and Chrome process with the frontend working directory restored browser access. Those initial entries reflect the harness setup. The mock Full coverage and the Custom tab step in Analyze were corrected for the latest retest.
 
### Groq and isolated API
 
- Groq chat · Bundled fictional NDA · Real FastAPI and real Groq. Uploaded and indexed the sample. Two chat turns reached Groq, including a context rewrite on the second turn. The follow-up returned a sourced draft on page 2. No API keys or document excerpts were written into this report.
- Saved reviews · Real FastAPI and isolated SQLite with generated verdict fixtures. Quick and Full saves, old-client behavior, a seeded 17-check row without a profile, edits, PDF bytes, invalid IDs, duplicate IDs, and out-of-scope questions passed. Only the disposable saved record and its copied PDF were deleted.
- Facts and revisions · Real PDF extraction on the fictional pair. The facts and comparison requests passed. The comparison verified a three-year original duration.
- Analyze, History, Analytics and Research · Real FastAPI and isolated SQLite. A deterministic verdict exercised the single-check route and persisted result, original file, and Analytics. The Research metrics API returned HTTP 200.
- Windows held one test log and some Chroma index files open during automatic temporary-directory cleanup. Their application assertions finished first. Cleanup is tracked separately from the test outcomes.

- `/review/nda` · bundled NDA facts, custom rules, and revision · 390×844 · simulated API and real browser · PASS — all group assertions met

- `/review/nda` · public NDA Full with simulated verdicts · 390×844 · simulated API and real browser · PASS — all group assertions met

- `/reviews` · quick, full, and pre-profile saved snapshot list · 390×844 · simulated API and real browser · PASS — all group assertions met

- `/reviews/:id` · quick save, source, edit and delete, and older full print · 390×844 · simulated API and real browser · PASS — all group assertions met

- `/app` · single-statement Analyze with bundled NDA · 390×844 · simulated API and real browser · PASS — all group assertions met

- `/history` · one recorded analysis and source PDF · 390×844 · simulated API and real browser · PASS — all group assertions met

- `/analytics` · one recorded analysis in report cards · 390×844 · simulated API and real browser · PASS — all group assertions met

### First attempt at the running frontend

- Port 5173 responded on both hostnames. The IP address reached the AquaStress frontend, so its route failures were a test setup issue. The direct retest below used localhost, which served EdgeLegal.

### Live browser retest against the user-started API and current checkout

- `/compare` · public Century Aluminum and La Jolla offer PDFs · 1400×850 · user-started stack, real browser · FAIL — locator.setInputFiles: Timeout 10000ms exceeded. Call log:  - waiting for locator('#offer-compare-A') 

- `/review/nda` · no upload, scope controls and compatible live backend · 1400×850 · test Vite frontend, real user-started API where applicable · PASS

- `/history` · user backend list only, no user document opened · 1400×850 · test Vite frontend, real user-started API where applicable · PASS

- `/analytics` · user backend dashboard or empty-state response · 1400×850 · test Vite frontend, real user-started API where applicable · PASS

- `/reviews` · user backend list only, no user document opened · 1400×850 · test Vite frontend, real user-started API where applicable · PASS

- `/review/nda` · no upload, scope controls and compatible live backend · 390×844 · user-started stack, real browser · FAIL — locator.isChecked: Timeout 10000ms exceeded. Call log:  - waiting for getByRole('radio', { name: /Quick review/ }) 

- `/research` · live metrics response and dashboard navigation · 1400×850 · test Vite frontend, real user-started API where applicable · PASS

- `/history` · user backend list only, no user document opened · 390×844 · user-started stack, real browser · FAIL — page.waitForResponse: Timeout 10000ms exceeded while waiting for event "response"

- `/review/offer` · public La Jolla offer and matching payroll figure · 1400×850 · test Vite frontend, real user-started API where applicable · FAIL — locator.waitFor: Timeout 10000ms exceeded. Call log:  - waiting for getByRole('region', { name: 'Promise check result' }).getByRole('heading', { name: 'Figure matches' }) to be visible 

- `/review/freelance` · public Transcat consulting agreement and source · 1400×850 · test Vite frontend, real user-started API where applicable · PASS

- `/compare` · public Century Aluminum and La Jolla offer PDFs · 1400×850 · test Vite frontend, real user-started API where applicable · PASS

- `/review/nda` · no upload, scope controls and compatible live backend · 390×844 · test Vite frontend, real user-started API where applicable · PASS

- `/history` · user backend list only, no user document opened · 390×844 · test Vite frontend, real user-started API where applicable · PASS

- `/analytics` · user backend dashboard or empty-state response · 390×844 · user-started stack, real browser · FAIL — locator.waitFor: Timeout 10000ms exceeded. Call log:  - waiting for getByRole('heading', { name: 'Analytics', exact: true }).or(getByText('No analyses yet', { exact: true })) to be visible 

- `/analytics` · user backend dashboard or empty-state response · 390×844 · test Vite frontend, real user-started API where applicable · PASS

- `/reviews` · user backend list only, no user document opened · 390×844 · test Vite frontend, real user-started API where applicable · PASS

- `/research` · live metrics response and dashboard navigation · 390×844 · test Vite frontend, real user-started API where applicable · PASS
 
### Check-level benchmark results collected so far
 
#### A · Bundled NDA, cold Quick

Real checkpoint · isolated FastAPI · Intel Core i7-1355U CPU · 2 pages · 3,364 PDF bytes

Upload and indexing 9.229 s · first result 36.959 s from upload start · finish 63.045 s

| Check ID | Seconds | HTTP | Model verdict |
| --- | ---: | ---: | --- |
| nda-1 | 27.694 | 200 | NotMentioned |
| nda-3 | 3.343 | 200 | NotMentioned |
| nda-4 | 2.207 | 200 | Entailment |
| nda-7 | 2.363 | 200 | Entailment |
| nda-8 | 5.553 | 200 | NotMentioned |
| nda-12 | 6.498 | 200 | NotMentioned |
| nda-16 | 4.404 | 200 | NotMentioned |
| nda-19 | 1.717 | 200 | Entailment |

#### B · Actuate/Open Text NDA, warm Full

Real checkpoint · isolated FastAPI · Intel Core i7-1355U CPU · 4 pages · 101,841 PDF bytes

Upload and indexing 3.516 s · first result 49.720 s from upload start · finish 827.778 s

| Check ID | Seconds | HTTP | Model verdict |
| --- | ---: | ---: | --- |
| nda-1 | 46.166 | 200 | Entailment |
| nda-2 | 38.043 | 200 | Contradiction |
| nda-3 | 37.652 | 200 | Entailment |
| nda-4 | 74.332 | 200 | Entailment |
| nda-5 | 76.869 | 200 | Entailment |
| nda-7 | 52.881 | 200 | Entailment |
| nda-8 | 41.653 | 200 | Entailment |
| nda-10 | 37.354 | 200 | Entailment |
| nda-11 | 37.852 | 200 | Entailment |
| nda-12 | 35.203 | 200 | Entailment |
| nda-13 | 66.267 | 200 | Entailment |
| nda-15 | 46.140 | 200 | Entailment |
| nda-16 | 39.173 | 200 | NotMentioned |
| nda-17 | 60.766 | 200 | Contradiction |
| nda-18 | 48.485 | 200 | Entailment |
| nda-19 | 44.696 | 200 | NotMentioned |
| nda-20 | 40.660 | 200 | Entailment |

#### C · Bundled NDA, warm Quick

Real checkpoint · isolated FastAPI · Intel Core i7-1355U CPU · 2 pages · 3,364 PDF bytes

Upload and indexing 1.135 s · first result 4.192 s from upload start · finish 17.901 s

| Check ID | Seconds | HTTP | Model verdict |
| --- | ---: | ---: | --- |
| nda-1 | 3.038 | 200 | NotMentioned |
| nda-3 | 2.099 | 200 | NotMentioned |
| nda-4 | 1.859 | 200 | Entailment |
| nda-7 | 1.887 | 200 | Entailment |
| nda-8 | 1.805 | 200 | NotMentioned |
| nda-12 | 2.075 | 200 | NotMentioned |
| nda-16 | 2.206 | 200 | NotMentioned |
| nda-19 | 1.777 | 200 | Entailment |


- `/reviews` · user backend list only, no user document opened · 390×844 · user-started stack, real browser · FAIL — locator.waitFor: Timeout 10000ms exceeded. Call log:  - waiting for getByRole('heading', { name: 'My reviews', exact: true }) to be visible 

- `/review/offer` · public La Jolla offer and matching payroll figure · 390×844 · test Vite frontend, real user-started API where applicable · FAIL — locator.waitFor: Timeout 10000ms exceeded. Call log:  - waiting for getByRole('region', { name: 'Promise check result' }).getByRole('heading', { name: 'Figure matches' }) to be visible 

- `/review/freelance` · public Transcat consulting agreement and source · 390×844 · test Vite frontend, real user-started API where applicable · PASS

- `/compare` · public Century Aluminum and La Jolla offer PDFs · 390×844 · test Vite frontend, real user-started API where applicable · PASS

- `/research` · live metrics response and dashboard navigation · 390×844 · user-started stack, real browser · FAIL — locator.waitFor: Timeout 10000ms exceeded. Call log:  - waiting for getByRole('heading', { name: 'Research', exact: true }) to be visible 

- `/review/offer` · public La Jolla offer and matching payroll figure · 390×844 · user-started stack, real browser · FAIL — locator.setInputFiles: Timeout 10000ms exceeded. Call log:  - waiting for locator('input[type=file]') 

- `/review/freelance` · public Transcat consulting agreement and source · 390×844 · user-started stack, real browser · FAIL — locator.setInputFiles: Timeout 10000ms exceeded. Call log:  - waiting for locator('input[type=file]') 

- `/compare` · public Century Aluminum and La Jolla offer PDFs · 390×844 · user-started stack, real browser · FAIL — locator.setInputFiles: Timeout 10000ms exceeded. Call log:  - waiting for locator('#offer-compare-A') 

### Public offer retest with its actual currency wording

- `/review/offer` · public La Jolla offer, ambiguous dollar currency, source and follow-up · 1400×850 · test Vite frontend, real user-started API where applicable · PASS

- `/review/offer` · public La Jolla offer, ambiguous dollar currency, source and follow-up · 390×844 · test Vite frontend, real user-started API where applicable · PASS

### Live API became reachable

- An authorized localhost probe confirmed HTTP 200 on port 8765. The running API reported CPU Model 3, 17 checklist definitions, and eight Quick IDs.
- Live browser proof used an isolated Vite frontend from the edited checkout. Direct browser probes on port 5173 did not display the routes under test. The isolated frontend restored route rendering and used the same user-started API on 8765.
- Read-only History, Analytics, saved reviews, Research, and NDA scope controls passed at both viewports. No pre-existing user PDF was opened.
- The Transcat consulting PDF and the two public offer comparison PDFs passed in the browser-only flows. The La Jolla offer states a dollar amount using a bare dollar sign. The promise-check test was corrected to expect an unverified USD comparison and to require access to the actual clause.

### Focused retest of PDF scale, narrow navigation and estimator

- `/review/sample-nda` · zoom alignment, narrow navigation and ETA calculations · 1400×850 · test Vite frontend, real user-started API where applicable · PASS

- `/review/sample-nda` · zoom alignment, narrow navigation and ETA calculations · 320×740 · test Vite frontend, real user-started API where applicable · PASS
 
### How the wait display uses the benchmarks
 
- Model 3 is the locked EdgeLegal checkpoint built on the DeBERTa-v3-large MNLI/FEVER/ANLI backbone. The benchmark used the 1,740,399,859-byte seed 2026 checkpoint with the configured 192-token overlap. Runtime was FP32 on a 13th Gen Intel Core i7-1355U using PyTorch 2.14.0+cpu and 10 inference threads.
- Initial estimates apply to Model 3 on CPU and two extracted-text ranges near the fixtures. About 800–1,500 characters use a 1.5–8 s warm check band and a 20–40 s cold first check band. About 11,500–15,500 characters use a 30–85 s warm check band and a 50–125 s first check band. The longer cold band includes an allowance based on the cold start measured with the bundled NDA. A cold first check on the public NDA was not timed separately.
- When the first check starts, combine its remaining allowance with the warm allowance for the checks still queued. Round the display outward in 5-, 10-, or 30-second increments according to the total. The range begins after indexing. Device, document density, and other work on the CPU can change the actual time.
- After two successful checks in a review, use up to five recent warm successful check durations to update the band. The low bound is 85% of the shortest sample and the high bound is 125% of the longest. A cold first success, failures, deliberate stops, and manual retries do not enter the warm samples.
- The card says Estimating time remaining when there is no matching initial reference and insufficient samples. An active check beyond its applicable upper bound gets the slow-check message. The counter moves after a request finishes, including failed requests. Completion reports failures separately. Elapsed review time excludes time spent stopped and separate manual retries.

### Live browser smoke with the real checkpoint on the running API

- `/review/nda` · fictional NDA · 1400×850 · real user API, current checkout in browser · START — live Model 3 cpu, model previously cold
 
### Final isolated benchmark
 
#### D · Actuate/Open Text NDA, warm Quick

Real checkpoint · isolated FastAPI · 4 pages · 101,841 bytes · 2.604 s upload/indexing · 43.225 s to first result · 357.484 s overall

| Check ID | Seconds | HTTP | Model verdict |
| --- | ---: | ---: | --- |
| nda-1 | 40.596 | 200 | Entailment |
| nda-3 | 59.187 | 200 | Entailment |
| nda-4 | 44.761 | 200 | Entailment |
| nda-7 | 46.482 | 200 | Entailment |
| nda-8 | 37.663 | 200 | Entailment |
| nda-12 | 35.304 | 200 | Entailment |
| nda-16 | 43.805 | 200 | NotMentioned |
| nda-19 | 47.049 | 200 | NotMentioned |
 
- All four isolated timing runs finished and all 41 checklist requests returned HTTP 200. The Windows Chroma and log handles that prevented automatic cleanup were released on exit. All three exact disposable data directories were removed afterward.
- The first timing run kept its normal diagnostic log path. The PDF, document record, embeddings, and analysis artifacts used isolated directories. Later isolated processes wrote their logs alongside the disposable data.

- `/review/nda` · fictional NDA · 1400×850 · real user API, current checkout in browser · PASS — Quick completed 8/8 with no failed requests in 51.7 seconds

- `/reviews/:id` · fictional NDA · 1400×850 · real user API, current checkout in browser · PASS — real Quick snapshot reopened with correct profile, persisted question edit and opened PDF

- `/reviews` · fictional NDA · 1400×850 · real user API, current checkout in browser · PASS — deleted only the disposable Quick snapshot and its test upload

- `/app` · fictional NDA · 1400×850 · real user API, current checkout in browser · PASS — real single-statement Model 3 request returned Entailment

- `/history` · fictional NDA · 1400×850 · real user API, current checkout in browser · PASS — reopened only the disposable single-check result and original PDF

- `/analytics` · fictional NDA · 1400×850 · real user API, current checkout in browser · PASS — loaded real analytics with the test analysis present

- `/nda-review/…` · fictional NDA · 1400×850 · real user API, current checkout in browser · Test upload cleanup PASS

### Direct browser retest on localhost:5173 and the live API

- `/review/nda` · no upload, scope controls and compatible live backend · 1400×850 · user-started stack, real browser · PASS

- `/history` · user backend list only, no user document opened · 1400×850 · user-started stack, real browser · PASS

- `/analytics` · user backend dashboard or empty-state response · 1400×850 · user-started stack, real browser · PASS

- `/reviews` · user backend list only, no user document opened · 1400×850 · user-started stack, real browser · PASS

- `/research` · live metrics response and dashboard navigation · 1400×850 · user-started stack, real browser · PASS

- `/review/offer` · public La Jolla offer, ambiguous currency with source proof · 1400×850 · user-started stack, real browser · PASS

- `/review/freelance` · public Transcat consulting agreement and source · 1400×850 · user-started stack, real browser · PASS

- `/compare` · public Century Aluminum and La Jolla offer PDFs · 1400×850 · user-started stack, real browser · PASS

- `/review/nda` · no upload, scope controls and compatible live backend · 390×844 · user-started stack, real browser · PASS

- `/history` · user backend list only, no user document opened · 390×844 · user-started stack, real browser · PASS

- `/analytics` · user backend dashboard or empty-state response · 390×844 · user-started stack, real browser · PASS

- `/reviews` · user backend list only, no user document opened · 390×844 · user-started stack, real browser · PASS

- `/research` · live metrics response and dashboard navigation · 390×844 · user-started stack, real browser · PASS

- `/review/offer` · public La Jolla offer, ambiguous currency with source proof · 390×844 · user-started stack, real browser · PASS

- `/review/freelance` · public Transcat consulting agreement and source · 390×844 · user-started stack, real browser · PASS

- `/compare` · public Century Aluminum and La Jolla offer PDFs · 390×844 · user-started stack, real browser · PASS
 
## Final QA results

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

### Performance

| Fixture | Profile | Load state | Upload and index | First result from upload start | Complete |
| --- | --- | --- | ---: | ---: | ---: |
| Bundled NDA | Quick | Cold | 9.229 s | 36.959 s | 63.045 s |
| Bundled NDA | Quick | Warm | 1.135 s | 4.192 s | 17.901 s |
| Actuate/Open Text NDA | Quick | Warm | 2.604 s | 43.225 s | 357.484 s |
| Actuate/Open Text NDA | Full | Warm | 3.516 s | 49.720 s | 827.778 s |

### Verification limits and cleanup

- All 15 routes had a passing check. The intentional failure, slow, stop, and resume cases used controlled browser responses. The real Model 3 and Groq checks have separate entries above.
- The Full checklist was measured in the isolated FastAPI process. Full persistence and older snapshot compatibility were verified through isolated SQLite and browser simulations. The live browser write tests used a disposable Quick review and a single Analyze result.
- `localhost:5173` served EdgeLegal. The initial request to `127.0.0.1:5173` served the unrelated AquaStress frontend, which explains the wrong-host test failures. The direct retest on the correct hostname passed at both viewports.
- Both live test uploads and their associated records were removed. The Windows-locked isolated test directories were removed after their processes released the file handles. The temporary Markdown report remains for review.
- Stop takes effect once the in-flight request settles. A request that never returns can leave the page in the stopping state. Timing for other device and document ranges begins once the running review supplies enough observations.
- Frontend lint finished without errors and reported 10 existing warnings. The production build completed with the existing bundle-size warning.


 
### Quick checklist mapping
 
| ID | Topic |
| --- | --- |
| nda-1 | Identification of confidential information |
| nda-3 | Verbal disclosures |
| nda-4 | Permitted use |
| nda-7 | Sharing with advisers or third parties |
| nda-8 | Notice of legally required disclosure |
| nda-12 | Independent development |
| nda-16 | Return or destruction |
| nda-19 | Obligations after termination |
 
### Reproducing the checks
 
1. Open the repository frontend at http://localhost:5173/review/nda and confirm /health responds on the configured local API. Inspect GET /nda-review/checklist for the eight Quick IDs, 17 canonical definitions, and the active engine metadata.
2. Upload the bundled sample PDF and watch the status move through indexing, preparing, and checking. Check the progress count after the first finding appears. Open its source and use the chat composer while the checklist continues.
3. Select Stop while a check is active. Confirm one final result arrives before the review stops. Resume and confirm the first request after resuming is the next checklist ID on the same uploaded document.
4. Save the Quick review, reopen the detail, edit a question, and open the PDF again. For compatibility, use an isolated test database with a 17-check snapshot created before the profile field existed. Confirm it appears as Full, accepts a question edit, and opens the print view.
5. In the browser test harness, hold a check beyond the estimated upper bound and fail one later request with HTTP 503. Verify the timer continues during the slow check and the failure is counted only after the response. Retry it from its finding and verify the success and failure totals.
6. Run the full checklist in isolation for realistic timing. Use separate disposable upload, search index, and SQLite directories. Record the active model and hardware, PDF size and text length, upload time, first-result time, all check durations, and total. Clean up after Windows releases the process handles.
7. Use fictional text for the hosted chat smoke test. Verify the second question includes prior context and a citation opens the correct page. Track this separately from the local checkpoint and deterministic browser checks.
 
### Saved review compatibility
 
Quick saves require exactly the eight Quick IDs. Full saves require all 17 canonical IDs. IDs must be unique, and questions must refer to a finding in the chosen scope. A save request from an older client defaults to Full. The database has enough information to derive each profile from its validated check count, including existing 17-check snapshots.

### Subsequent changes after the QA run

- Finding cards gained an inline question editor, a direct Ask chatbot action for NDA documents, and Double-check loading and per-card error feedback. These later changes passed a frontend build. They have not been verified end-to-end in the browser.
- The visual system gained warm neutral and forest-green themes, a floating frosted landing navbar, a Home link in the shared product navigation, and recolored landing hero and final call to action. The latest frontend build passed. Desktop, mobile and both-theme visual checks remain outstanding.
- My reviews stores saved NDA reviews. Analysis History contains the older single-check results. The user reported difficulty locating recent saved PDFs. No live verification of their specific PDFs or History cross-link was completed in this documentation pass.
- The supplied animated WebGL gradient and liquid-glass examples were discussed. The proposed animated background integration has not been implemented.
