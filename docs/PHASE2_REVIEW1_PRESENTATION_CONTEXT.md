# EdgeLegal — Major Project Phase 2 Review 1

## Review details

- Review: Major Project Phase 2 Review 1.
- Total: 15 marks.
- Technology stack: 5 marks.
- UI design: 5 marks.
- Module identification and development: 5 marks.
- A and B sections: 4 December 2026.
- C and D sections: 5 December 2026.
- E and F sections: 7 December 2026.

This is the text and presentation context for the review. Add the team members, guide, department, institution and section from the team's actual details.

## Project title

**EdgeLegal — AI-Assisted Document Review with Source-Linked Findings**

## Project overview

EdgeLegal is a document-review project that combines natural language inference, information retrieval and a web interface. Its research focuses on checking statements against non-disclosure agreements, or NDAs. Its website provides separate workflows for reviewing NDAs, employment offer letters, freelance agreements and product terms.

The user can upload a readable NDA PDF, run a checklist, view findings and their source passages, ask questions about the document, and save a local review. Other pages provide browser-based tools for finding relevant wording in offer letters, freelance agreements and pasted terms.

The system is designed as a document-review aid. Users should read findings against the original wording and seek professional advice when appropriate.

## Problem statement

Legal and commercial documents are often lengthy and difficult for non-specialists to understand. Important conditions may be scattered across different sections. A reader may need to find confidentiality obligations, notice periods, compensation terms, cancellation rules or payment deadlines before deciding what questions to ask.

Manual review takes time. General-purpose AI can produce an explanation, but a user still needs to identify the exact document wording behind an answer and verify it in context.

EdgeLegal explores a structured workflow in which the document, checklist findings, original passages and questions remain connected. Its research separately evaluates how well models classify statements and how much evidence survives retrieval and citation selection.

## Project objectives

1. Extract readable text from uploaded PDF documents.
2. Identify document passages relevant to predefined review topics.
3. Classify selected NDA hypotheses as Entailment, Contradiction or Not Mentioned using the trained document model.
4. Show the source page and a yellow highlight when the passage can be located in the PDF.
5. Support document questions using context-aware hybrid retrieval and a hosted language model.
6. Provide separate workflows for offers, freelance agreements and terms and conditions.
7. Allow users to prepare questions and explicitly save and reopen NDA reviews.
8. Evaluate model and retrieval behavior using ContractNLI data.

## Technology stack — 5 marks

### Programming languages

| Language | Where it is used | Reason for selection |
| --- | --- | --- |
| TypeScript | Frontend pages, shared components, navigation and browser-side document review. | Type checking helps maintain clear interfaces for findings, citations and API responses. |
| Python | Backend API, PDF processing, retrieval, model inference and experiments. | Python has mature libraries for machine learning, NLP, document processing and web APIs. |
| HTML and CSS | Page structure and styling through React and Tailwind. | They provide the foundation for accessible, responsive web interfaces. |

### Frontend technologies

| Technology | Use in EdgeLegal | Reason for selection |
| --- | --- | --- |
| React | Builds pages and reusable interface components. | Component reuse supports consistent navigation, review cards, dialogs and forms. |
| TypeScript | Defines frontend data structures and component interfaces. | It makes application behavior easier to maintain as features grow. |
| Vite | Frontend development server and production build tool. | It provides a fast development workflow for the React application. |
| Tailwind CSS | Styles pages, responsive layouts and design tokens. | Utility classes support consistent styling across multiple pages. |
| React Router | Defines page routes and navigation. | It supports movement between the dashboard, document tools and saved reviews. |
| React-PDF and PDF.js | Displays PDF pages and supports source navigation. | They let users read the document inside the web interface. |
| Radix UI | Provides accessible primitives such as dialogs, switches and tabs. | It helps implement keyboard-accessible interactive controls. |
| Framer Motion | Adds transitions and motion to selected interface elements. | It supports visual feedback and transitions between UI states. |
| Lucide React | Provides icons. | A consistent icon set makes navigation and controls easier to recognize. |

### Backend technologies

| Technology | Use in EdgeLegal | Reason for selection |
| --- | --- | --- |
| FastAPI | Exposes the document upload, analysis, chat, history and review endpoints. | It supports structured Python APIs and typed request/response models. |
| Uvicorn | Runs the FastAPI application. | It is an ASGI server suitable for local development and API serving. |
| PyMuPDF | Extracts PDF text and locates source text on pages. | It supports text extraction and page-coordinate lookup for citations. |
| Pydantic | Validates request and response data. | Explicit schemas help keep API input and output consistent. |
| SQLite | Stores local document records, analysis history and saved NDA review snapshots. | It provides lightweight persistent storage for the local application. |
| ChromaDB | Stores and searches indexed document chunks. | It supports similarity search for document retrieval. |
| Groq API | Provides hosted language-model operations for document chat and selected review tools. | It supplies a hosted model for generating answers and explanations from retrieved context. |

### AI, NLP and retrieval tools

| Technology | Use in EdgeLegal | Reason for selection |
| --- | --- | --- |
| PyTorch | Loads and runs the trained document-level model. | It supports model training and inference. |
| Hugging Face Transformers | Supplies the DeBERTa architecture and tokenizer. | It provides pretrained transformer models and tokenization tools. |
| DeBERTa-v3-large NLI backbone | Foundation of the trained Model 3 NDA classifier. | The project fine-tuned an existing NLI model for document-level contract inference. |
| Sentence Transformers and BGE-small | Creates embeddings for semantic retrieval. | Semantic search can find related wording even when a question uses different words. |
| BM25 | Lexical search over indexed document passages. | Keyword-based retrieval complements semantic retrieval. |
| scikit-learn | Used in research experiments and evaluation. | It supplies standard classifiers, metrics and analysis utilities. |
| LangGraph | Available in the backend dependencies for research-oriented agent workflows. | It supports experiments involving multi-step review and tool use. |

### Software tools and development environment

- Git is used for version control.
- Visual Studio Code or another editor can be used to develop the frontend and backend.
- A browser is used to run and inspect the website.
- Python virtual environments manage backend dependencies.
- npm manages the frontend dependencies.
- Kaggle was used for the reported Model 3 training run.
- PyTorch, Transformers and scikit-learn support the training and evaluation pipeline.
- Postman or the FastAPI-generated API interface may be used for manual endpoint checks, if available in the team's environment.

### Technology-selection summary

The project uses React and TypeScript to build a multi-page interface, FastAPI and Python to expose document-processing and model operations, PyMuPDF and PDF.js to work with source documents, and a combination of lexical and semantic retrieval to identify relevant passages. The document-level model performs the NDA classification task. Groq supports selected language-generation features.

## High-level system flow

1. A user selects a document review workflow.
2. For NDA review, the user selects Quick or Full review and uploads a readable PDF.
3. The backend saves the PDF locally, extracts text, segments it into passages and creates a search index.
4. The document model processes the NDA against each selected checklist statement.
5. The backend returns a finding and any source passages it can verify on the PDF page.
6. The frontend displays the findings, document popup and chat interface.
7. A user can ask questions, inspect sources, create question drafts and save the review.
8. The chatbot retrieves relevant indexed passages using lexical and semantic search and may use Groq to generate an answer.

The offer, freelance and terms pages have their own browser-side workflows. They do not all use the NDA model or indexed chatbot.

## UI design — 5 marks

### Home page

**Purpose:** Introduces EdgeLegal and helps the user reach the document workspace.

**Main elements:**

- EdgeLegal branding and a floating navigation bar.
- Project introduction and a visual representation of document analysis.
- Links to the dashboard, document upload and sample review.
- Sections explaining the product and its capabilities.
- Light and dark themes.

**Design explanation:** The landing page gives a first-time visitor a route into the product. Recent styling uses charcoal, green and neutral colors with translucent navigation.

### Login and registration page

The current application routes do not include a login or registration page. The NDA review is a local development workflow and does not currently implement a full user-account system.

For the review, state this accurately:

> “The current prototype uses a locally enabled review workflow. Login and registration are not yet implemented. They can be considered as future work if the product is deployed for multiple users.”

Do not present a sample or concept screen as a working authentication module.

### Dashboard

**Purpose:** Provides an entry point for the available document tools.

**Main elements:**

- A prominent NDA review entry point.
- Cards for terms and conditions, offer letters, freelance agreements and offer comparison.
- A link to saved reviews.
- A collapsible sidebar for product navigation.
- A theme toggle and document upload action.

**Design explanation:** The dashboard groups the product by user task so that a user can choose the relevant document type.

### NDA review page

**Purpose:** Shows checklist results together with the document and chatbot.

**Main elements:**

- Quick review with eight checks and Full review with 17 checks.
- PDF upload control.
- Review status, elapsed time, completed checks and a local wait estimate where applicable.
- Finding cards and status filters.
- A PDF popup with page controls, zoom and source highlighting.
- A document chatbot and citation links.
- Key facts, custom rules and revision comparison.
- Question drafting, review saving and local data deletion.

**Design explanation:** The user can inspect completed findings and ask document questions while the selected checks continue. The PDF popup supports reading the source in context.

### Saved reviews and history

**My reviews** contains NDA reviews explicitly saved by the user. It allows a user to reopen a saved review and its original PDF and edit questions.

**Analysis History** contains older single-statement analyses. It is a separate page. The distinction has caused user confusion and remains an area for improvement.

### Other product pages

- **Terms and conditions reader:** Accepts pasted text and identifies wording for topics such as cancellation, refunds, recurring charges, data sharing, disputes and liability.
- **Offer letter review:** Reads a PDF in the browser and identifies topics such as salary, benefits, joining conditions, probation and notice.
- **Freelance agreement review:** Identifies topics such as payment, deliverables, revisions, ownership and termination, and helps prepare a client email draft.
- **Compare offers:** Displays relevant wording from two offer PDFs side by side.
- **Research and analytics:** Present research information and historical analysis metrics.
- **Privacy:** Describes how document data is processed and stored in the current workflows.

### Navigation and usability

- The product uses a compact sidebar with expandable labels.
- Users can move between the dashboard, document tools, saved reviews, History, Analytics and Research.
- A Home link returns to the landing page.
- The document upload action is available in the shared product header.
- The review page includes progress and slow-check feedback for long-running NDA checks.
- The interface supports light and dark themes.

The latest visual and question/chat button changes passed a frontend build. They still need a fresh end-to-end browser check after the final changes.

## Module identification and development — 5 marks

### Module 1 — User interface and navigation

**Purpose:** Give users access to the product's review workflows.

**Functionality:**

- Displays the landing page, dashboard and document-specific pages.
- Provides navigation, forms, buttons and theme switching.
- Displays results, progress, errors and source links.
- Adapts the layout for different viewport sizes.

**Implementation:** React, TypeScript, React Router, Tailwind CSS and shared UI components.

**Status:** Implemented. The latest visual changes need further browser verification.

### Module 2 — Document upload and PDF processing

**Purpose:** Accept a readable PDF and prepare its content for review.

**Functionality:**

- Receives an NDA PDF through the backend upload endpoint.
- Saves the uploaded PDF in local backend storage.
- Extracts text page by page.
- Segments extracted text into passages or clauses.
- Rejects PDFs when readable text cannot be extracted for indexing.

**Implementation:** FastAPI, PyMuPDF and the project's clause parser.

**Status:** Implemented for the local NDA workflow. Offer and freelance pages also read PDFs in the browser for their own pattern-based review.

### Module 3 — Document indexing and retrieval

**Purpose:** Find document passages relevant to a user's question.

**Functionality:**

- Converts indexed passages to vector embeddings.
- Stores embeddings and metadata in ChromaDB.
- Uses semantic retrieval and BM25 lexical retrieval for NDA chat.
- Combines retrieved candidates and checks source text against the PDF.

**Implementation:** BGE-small embeddings, Sentence Transformers, ChromaDB and BM25.

**Status:** Implemented for the NDA document chat. Retrieval experiments are also recorded separately in the research artifacts.

### Module 4 — NDA classification and checklist review

**Purpose:** Evaluate predefined NDA hypotheses against the uploaded document.

**Functionality:**

- Runs eight checks in Quick review or 17 in Full review.
- Processes checks sequentially.
- Uses the document-level Model 3 when the configured engine selects its checkpoint.
- Returns a three-way model result and source evidence when available.
- Shows failed checks and permits retry.

**Implementation:** Fine-tuned DeBERTa-v3-large-based Model 3, PyTorch, Transformers and FastAPI.

**Status:** Implemented and connected to the local website. A real Quick run and an isolated Full inference benchmark were completed. Complete live adapter parity with all benchmark predictions has not been established.

### Module 5 — Source document and citation viewer

**Purpose:** Help the user inspect the wording behind a finding or answer.

**Functionality:**

- Opens the source PDF in a popup.
- Navigates to the cited page.
- Displays the quotation and a yellow highlight when coordinates are available.
- Supports page navigation and zoom.

**Implementation:** React-PDF, PDF.js and PyMuPDF source-coordinate lookup.

**Status:** Implemented. The earlier QA run checked sample PDF navigation and highlight alignment during zoom. A source without a reliable bounding box can still show the page and quotation.

### Module 6 — Document chatbot

**Purpose:** Answer questions using the uploaded NDA and available source passages.

**Functionality:**

- Accepts user questions and recent conversation context.
- Retrieves relevant passages using lexical and semantic search.
- Uses Groq for supported answer-generation and query-rewriting operations.
- Shows source citations for the user to inspect.
- Allows an added question to be sent directly to the chatbot.

**Implementation:** React chat component, FastAPI, BM25, BGE embeddings, ChromaDB and Groq.

**Status:** Implemented for NDA reviews. Real Groq chat was smoke-tested with a fictional NDA. The later direct-question button passed a build and needs a fresh browser test.

### Module 7 — Questions and review actions

**Purpose:** Help users prepare points to clarify with the other party.

**Functionality:**

- Adds a suggested question from a finding.
- Allows the question to be edited or removed.
- Collects questions for copying and review.
- Supports Double-check through a wider passage search.
- Allows a valid draft question to be sent to the chatbot.

**Status:** Implemented. Loading and error feedback was added for Double-check. Repeated searches can return the same result, and the latest interaction changes need further browser verification.

### Module 8 — Saved reviews and history

**Purpose:** Preserve selected review results and make them accessible later.

**Functionality:**

- Explicitly saves an NDA review snapshot and its original PDF locally.
- Reopens saved findings and questions.
- Allows question updates on a saved review.
- Lists earlier single-statement analyses separately in History.
- Supports local document data deletion.

**Implementation:** SQLite, backend file storage and FastAPI endpoints.

**Status:** Implemented. Quick review save, reopen and editing were tested with a disposable fictional document. Older Full snapshot compatibility was tested in isolated storage and simulated browser flows.

### Module 9 — Terms and conditions reader

**Purpose:** Help users locate relevant wording in pasted terms or privacy policies.

**Functionality:**

- Accepts pasted text.
- Identifies passages for predefined topics such as cancellation, refunds and data sharing.
- Highlights the matched source text.
- Supports question drafting.

**Implementation:** Browser-side TypeScript topic and phrase matching.

**Status:** Implemented as a demo. It has not been evaluated as a general legal-language model.

### Module 10 — Offer-letter review and comparison

**Purpose:** Help users find and compare important employment-offer wording.

**Functionality:**

- Reads a PDF in the browser.
- Identifies topics including pay, benefits, joining conditions, probation and notice.
- Checks selected salary or probation promises when the source provides sufficiently explicit information.
- Compares relevant wording from two offer PDFs.

**Implementation:** PDF.js-based text extraction and browser-side pattern matching.

**Status:** Implemented as a demo. A real public offer with an ambiguous dollar symbol correctly produced an unverified comparison in the recorded QA run.

### Module 11 — Freelance agreement review

**Purpose:** Help freelancers identify wording related to payment, scope, ownership and exit.

**Functionality:**

- Reads a PDF in the browser.
- Finds relevant passages for payment, deliverables, revisions, ownership and termination.
- Allows questions to be drafted and used in an email preview.

**Implementation:** PDF.js-based extraction and browser-side pattern matching.

**Status:** Implemented as a demo. The recorded QA used fictional and public consulting-agreement fixtures.

### Module 12 — Research, analytics and evaluation

**Purpose:** Track the project's research experiments and present selected analysis information.

**Functionality:**

- Records and reports model and retrieval experiments.
- Displays research information in the website.
- Shows analytics for saved individual analyses.
- Stores results, manifests and comparisons for research review.

**Implementation:** Python evaluation scripts, saved JSON artifacts, React and charting libraries.

**Status:** Multiple experiments and model evaluations have been completed. Some comparisons, independent citation-support evaluation and final paper work remain pending.

## Development process

1. **Problem definition:** Identify the difficulty of reviewing long agreements and retrieving supporting passages.
2. **Literature and dataset review:** Study ContractNLI, document-level NLI, retrieval and related legal-document systems.
3. **Initial classifier and retrieval experiments:** Compare prepared evidence and retrieved clauses using DeBERTa and different retrieval strategies.
4. **Document-level modeling:** Train and evaluate models that process overlapping document windows.
5. **Model 3 development:** Fine-tune the larger DeBERTa-v3 NLI backbone with evidence-related features and compare it with the earlier document model.
6. **Backend development:** Implement PDF upload, extraction, indexing, inference, document questions, storage and APIs.
7. **Frontend development:** Build the landing page, dashboard, review workspaces, document viewers and additional document-specific pages.
8. **Integration:** Connect the local NDA review to Model 3 and the document chatbot to retrieval and Groq.
9. **Testing and refinement:** Test routes, review states, source navigation and saved reviews, then improve loading feedback, navigation and UI.

## Model and evaluation information

### Dataset

The research uses ContractNLI, an NDA dataset for document-level natural language inference. The task classifies whether an agreement entails, contradicts or does not mention a given hypothesis, and provides evidence annotations for relevant cases.

### Model 3

Model 3 uses the pretrained MoritzLaurer DeBERTa-v3-large NLI backbone and was fine-tuned on ContractNLI. It processes the document in overlapping windows and combines evidence-related information for a document-level verdict.

### Main results

| Evaluation | Earlier document model | Model 3 |
| --- | ---: | ---: |
| Development accuracy | 893/1,037, or 86.11% | 928/1,037, or 89.49% |
| Matched test accuracy | 1,560/1,751, or 89.09% | 1,590/1,751, or 90.81% |
| Matched test contradiction cases correctly classified | 138/189 | 145/189 |

Model 3 also scored 1,883/2,091, or 90.05%, on the full official test split. The matched and full test results use different denominators. The matched comparison evaluates the combined model configuration; it does not isolate the contribution of each model change.

### Performance in the local prototype

On the recorded CPU benchmark, the bundled two-page NDA Quick review took about 63 seconds from a cold start and 18 seconds when the model was already loaded. A public four-page NDA took about six minutes for warm Quick review and nearly 14 minutes for warm Full review. Times depend on the document and machine.

## Current research paper scope

### Proposed research question

When EdgeLegal gets an NDA verdict right, how much annotated evidence is lost between the model's highest-ranked evidence window and the citation shown to the reviewer? Can a different citation-selection method recover that evidence within the same reading budget?

The proposed paper studies evidence attribution in the project's document-review pipeline. It holds the verdict fixed when comparing citation-selection methods, so the evaluation can focus on what evidence reaches the reader.

### What has already been measured

An offline development-set audit used saved predictions and evidence windows from the **earlier document-level model**. Among 544 correctly classified cases that required evidence:

- The highest-ranked evidence window contained at least one complete annotated span in 511 cases.
- The selected single clause contained at least one complete annotated span in 406 cases.
- The selection step therefore lost complete annotated-span coverage in 105 cases, equal to 19.3% of the 544 cases.
- In each of those 105 cases, another clause within the same window contained a complete annotated span.

This measurement concerns annotated-span containment. It does not independently prove whether the displayed citation supports the verdict. The audit used flat contract text and one logical page per contract, so PDF page and highlight correctness require separate evaluation.

### What remains to be done

1. Compare the existing citation selector with alternative selection methods while keeping verdicts fixed.
2. Apply the same reading or character budget to the methods.
3. Measure evidence recovered and evidence newly lost, including results for contradictions.
4. Arrange independent review of whether a sample of displayed passages actually supports each verdict.
5. Evaluate on an appropriate held-out cohort and disclose earlier test-set inspection.
6. Present the limitations and compare with relevant prior research.

The alternative-selector comparison and independent support review are **pending**. The 105-case finding must not be attributed to Model 3 because the audit used the earlier document model.

### Relationship to Model 3

Model 3 is a separate verdict-model improvement. On the matched 1,751-case test cohort, the earlier document model scored 89.09% and Model 3 scored 90.81%. This comparison assesses their combined model configurations. It does not establish that Model 3 improves citation quality.

### Suggested research-scope slide

**Title:** Current research focus — from verdict to citation

**Question:** How much supporting annotated evidence is lost when EdgeLegal selects one citation from its model's top evidence window?

**Current result:** In 544 correct development cases requiring evidence, complete-span coverage fell from 511 top windows to 406 selected clauses.

**Next experiment:** Compare citation selectors under the same reading budget and independently review whether displayed passages support the verdict.

**Status:** Initial audit completed. Controlled comparison and independent support review pending.

### Suggested explanation to the review panel

“Our current research examines not only whether the model predicts the correct NDA verdict, but also whether the evidence presented to a reader preserves the annotated supporting text. In our initial development audit, some supporting evidence present in the top model window was lost when one clause was selected. Our next step is to compare citation-selection methods under the same reading budget and independently assess their support for the verdict.”

Sources: [Research paper draft](../researchpaper_claude/paper_draft.md), [literature review](../researchpaper_claude/literature_review.md), [citation audit data](../results/document-nli/citation_selection_dev.json), [Model 3 report](../results/document-nli-model3/MODEL3_RESULTS.md).


## Completed work and current limitations

### Completed or implemented

- Multi-page React website with a dashboard and document-specific workflows.
- NDA PDF upload, extraction and indexing.
- Quick and Full NDA checklist review.
- Model 3 integration for the local analysis path.
- Findings with source passage and PDF navigation.
- NDA chatbot using hybrid retrieval and Groq.
- Saved NDA reviews and question editing.
- Terms, offer, freelance and offer-comparison demo pages.
- Research experiments and recorded Model 3 results.

### Limitations and pending work

- Login and registration are not implemented.
- Offer, freelance and terms workflows use pattern matching and do not share the evaluated NDA model.
- The NDA chatbot and some other operations can send questions and selected excerpts to Groq.
- Long NDA reviews can take several minutes on a CPU.
- Stopping waits for the in-flight check. A request that never returns needs a recovery mechanism.
- Recent UI and direct-chat changes passed a frontend build but need a fresh browser test.
- Full live review, save and actual PDF export have not been verified together end to end.
- The current research does not establish legal correctness or general accuracy for every document type.
- Citation support and page/highlight correctness require separate evaluation from verdict accuracy.

## Suggested slide structure

| Slide | Title | Main content |
| --- | --- | --- |
| 1 | Project title | EdgeLegal, team details, guide, department and Phase 2 Review 1. |
| 2 | Problem and objectives | Why document review is difficult and what EdgeLegal aims to do. |
| 3 | Technology stack | Languages, frontend, backend, AI and storage technologies. |
| 4 | Technology selection | Reasons for choosing the major tools and frameworks. |
| 5 | UI design | Home page, dashboard, navigation and themes. |
| 6 | Document review UI | NDA upload, progress, findings, source PDF and chatbot. |
| 7 | Login and registration status | Current local prototype and future account-system work. |
| 8 | Module overview | List the implemented frontend, backend, model and retrieval modules. |
| 9 | Document and model modules | Upload, PDF extraction, indexing and NDA classification. |
| 10 | Review and chatbot modules | Findings, citations, hybrid retrieval, Groq chat and question drafts. |
| 11 | Additional document modules | Terms, offer letters, comparison and freelance agreements. |
| 12 | Development and testing | Development sequence, completed workflows and QA status. |
| 13 | Current research scope and results | Citation-loss question, 105-case finding, Model 3 results and pending evaluation. |
| 14 | Conclusion | Current prototype and the next steps. |

Combine slides if the review panel requires a shorter presentation. Include only team details and implementation claims that can be verified.

## Suggested explanation for a review panel

“EdgeLegal is an AI-assisted document-review prototype. Its NDA module extracts a readable PDF, analyzes predefined statements with a document-level NLI model and lets the user inspect source passages. A separate chatbot uses hybrid retrieval to find relevant document text and may use Groq to produce an answer. We also built browser-based workflows for terms, offer letters and freelance agreements. These additional workflows currently use pattern matching. The prototype saves selected NDA reviews locally and is still being improved for speed, usability and broader evaluation.”

## Possible review questions and answers

**Why did you choose React and TypeScript?**

React allows the interface to be divided into reusable components. TypeScript helps define the data passed between pages, components and APIs.

**Why did you choose FastAPI?**

The backend is written in Python because the model and document-processing libraries are also Python-based. FastAPI provides structured endpoints and request validation.

**Why use both BM25 and semantic search?**

BM25 retrieves based on word overlap. Semantic search retrieves based on embedding similarity. Combining them gives the retrieval workflow access to both signals.

**What does Model 3 predict?**

It evaluates an NDA hypothesis against document text and predicts Entailment, Contradiction or Not Mentioned.

**Does Contradiction mean that two clauses contradict each other?**

The benchmark label describes a contradiction between the hypothesis and the document. A separate method would be needed to establish every possible conflict between clauses.

**What happens if a source cannot be highlighted?**

The application can show the quotation and page when available. A precise highlight depends on locating the text reliably in the PDF.

**Does the chatbot run fully locally?**

Document indexing and the NDA model can run locally. The chatbot can send questions, conversation context and selected excerpts to Groq for supported operations.

**Are offer-letter and freelance findings produced by Model 3?**

The current offer and freelance pages use browser-side PDF extraction and pattern matching. They are distinct from the NDA model workflow.

**Why is NDA review slow on some documents?**

The current document model processes overlapping windows for each hypothesis and runs checks sequentially. CPU speed and document length affect the time.

**Is login implemented?**

No. The current review is a locally enabled prototype. An account system is a potential future module.

## References and project evidence

- [EdgeLegal master research and product context](EDGELEGAL_MASTER_CONTEXT.md)
- [Current product handoff](CURRENT_PRODUCT_HANDOFF.md)
- [Detailed QA report](TEMP_REVIEW_QA_REPORT.md)
- [Model 3 results and training report](../results/document-nli-model3/MODEL3_RESULTS.md)
- [Research paper working draft](../researchpaper_claude/paper_draft.md)
- [ContractNLI paper](https://aclanthology.org/2021.findings-emnlp.164/)

The project-specific results and QA statements above are drawn from the saved repository records. Team details, review section and any final presentation constraints should be filled in from the team's own information.
