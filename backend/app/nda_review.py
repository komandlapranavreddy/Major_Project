"""Local NDA checklist review over the existing single-statement service."""

import json
import os
from contextlib import contextmanager
from pathlib import Path
from threading import Lock
from urllib.parse import urlsplit
from uuid import UUID

import pymupdf as fitz
from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel

from app import saved_nda_reviews

from app.agent import live_service
from app.logging_config import omit_private_check_logs
from app.nda_comparison import RevisionComparisonResult, extract_comparison_fields
from app.nda_delete import delete_local_document
from app.nda_inspection import KeyFact, SourceAnswer, ask_pdf, double_check_pdf, explain_pdf_quote, extract_facts
from app.saved_nda_reviews import QUICK_CHECK_IDS, ReviewCoverage, SaveNdaReview, SavedReview, SavedReviewSummary
from app.schemas import ReportResult

LOOPBACK = {"127.0.0.1", "::1", "localhost"}
CHECKLIST = json.loads(Path(__file__).with_name("nda_checklist.json").read_text(encoding="utf-8"))
CHECKS = {check["id"]: check for check in CHECKLIST["checks"]}
review_lock = Lock()
chat_lock = Lock()
MAX_REVISION_BYTES = 15 * 1024 * 1024


def require_local_document_access(request: Request) -> None:
    origin = request.headers.get("origin")
    if (
        os.getenv("EDGELEGAL_ENABLE_LOCAL_NDA_REVIEW") != "1"
        or request.client is None
        or request.client.host not in LOOPBACK
        or request.url.hostname not in LOOPBACK
        or (origin and urlsplit(origin).hostname not in LOOPBACK)
    ):
        raise HTTPException(status_code=404, detail="Local NDA review is unavailable.")


router = APIRouter(prefix="/nda-review", dependencies=[Depends(require_local_document_access)])


def uploaded_pdf(doc_id: UUID) -> Path:
    path = live_service._uploaded_pdf(str(doc_id))
    if not path.is_file():
        raise HTTPException(status_code=404, detail="This uploaded PDF is no longer available.")
    return path


@router.get("/checklist")
def get_checklist():
    return {
        **CHECKLIST,
        "quick_check_ids": QUICK_CHECK_IDS,
        "review_engine": live_service.review_engine_status(),
    }


@router.get("/{doc_id}/coverage")
def get_coverage(doc_id: UUID):
    with fitz.open(uploaded_pdf(doc_id)) as pdf:
        page_lengths = [len(page.get_text().strip()) for page in pdf]
        return {
            "page_count": pdf.page_count,
            "unreadable_pages": [index for index, length in enumerate(page_lengths, 1) if length == 0],
            "text_characters": sum(page_lengths),
        }


@router.post("/{doc_id}/checks/{check_id}", response_model=ReportResult)
def run_check(doc_id: UUID, check_id: str):
    check = CHECKS.get(check_id)
    if check is None:
        raise HTTPException(status_code=404, detail="Unknown NDA checklist item.")
    with omit_private_check_logs():
        return run_verified_check(doc_id, check["statement"])


class RuleCheckRequest(BaseModel):
    statement: str


@router.post("/{doc_id}/rules/check", response_model=ReportResult)
def run_rule_check(doc_id: UUID, request: RuleCheckRequest):
    statement = request.statement.strip()
    if not 1 <= len(statement) <= 500:
        raise HTTPException(status_code=422, detail="Enter a rule of 1 to 500 characters.")
    # Rule text must not appear in diagnostic logs or single-check history.
    # Convert unexpected failures here so the outer middleware logs no traceback
    # carrying provider inputs or excerpts for this request.
    with omit_private_check_logs():
        try:
            return run_verified_check(doc_id, statement)
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(status_code=500, detail="This rule could not finish. Try again.") from None


def run_verified_check(doc_id: UUID, statement: str) -> ReportResult:
    if not review_lock.acquire(blocking=False):
        raise HTTPException(status_code=429, detail="Another checklist check is running. Try again shortly.")
    try:
        path = uploaded_pdf(doc_id)
        try:
            report = ReportResult(**live_service.run_agent(str(doc_id), statement))
        except live_service.NoIndexedClausesError as exc:
            raise HTTPException(status_code=422, detail="This PDF has no indexed text. Upload it again.") from exc
        except live_service.ReviewProviderError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc

        # The legacy result may cite a retrieved clause that the PDF cannot
        # substantiate. Check the actual page before offering it as evidence.
        verified = []
        if report.label in {"Entailment", "Contradiction"}:
            with fitz.open(path) as pdf:
                for citation in report.cited_clauses:
                    quote = " ".join(citation.text.split())
                    if not quote or not 1 <= citation.page <= pdf.page_count:
                        continue
                    source = " ".join(pdf[citation.page - 1].get_text().split())
                    if quote in source:
                        verified.append(citation)
        report.cited_clauses = verified
        return report
    finally:
        review_lock.release()


@router.post("/{doc_id}/compare", response_model=RevisionComparisonResult)
def compare_revision(doc_id: UUID, revision: UploadFile = File(...)):
    # Compare PDF text directly. The revised draft is neither indexed nor sent
    # to the model provider. FastAPI releases the temporary upload afterward.
    if revision.size is not None and revision.size > MAX_REVISION_BYTES:
        raise HTTPException(status_code=413, detail="Choose a PDF of 15 MB or less.")
    revision_data = revision.file.read(MAX_REVISION_BYTES + 1)
    if len(revision_data) > MAX_REVISION_BYTES:
        raise HTTPException(status_code=413, detail="Choose a PDF of 15 MB or less.")
    try:
        with fitz.open(stream=revision_data, filetype="pdf") as revised:
            if revised.needs_pass or not any(page.get_text().strip() for page in revised):
                raise HTTPException(status_code=422, detail="Upload an unlocked revision PDF with selectable text.")
            new_fields = extract_comparison_fields(revised)
        with fitz.open(uploaded_pdf(doc_id)) as original:
            return RevisionComparisonResult(original=extract_comparison_fields(original), revised=new_fields)
    except (fitz.FileDataError, fitz.EmptyFileError) as exc:
        raise HTTPException(status_code=422, detail="The revised file is not a readable PDF.") from exc


@router.get("/saved", response_model=list[SavedReviewSummary])
def list_saved_reviews():
    return saved_nda_reviews.list_reviews()


@router.put("/saved/{doc_id}", response_model=SavedReviewSummary)
def save_nda_review(doc_id: UUID, review: SaveNdaReview):
    if review.checklist_version != CHECKLIST["version"]:
        raise HTTPException(status_code=422, detail="Use the current checklist to save this review.")
    ids = [finding.id for finding in review.findings]
    expected = set(QUICK_CHECK_IDS) if review.profile == "quick" else set(CHECKS)
    if len(ids) != len(expected) or set(ids) != expected:
        raise HTTPException(status_code=422, detail=f"Finish the {review.profile} checklist before saving.")
    if not set(review.questions) <= expected:
        raise HTTPException(status_code=422, detail="Questions must belong to the selected checklist.")
    if any(len(question) > 4_000 for question in review.questions.values()):
        raise HTTPException(status_code=422, detail="Questions can be up to 4,000 characters each.")
    with document_operation():
        coverage = ReviewCoverage(**get_coverage(doc_id))
        return saved_nda_reviews.save_review(str(doc_id), CHECKLIST["name"], review, coverage)


@router.get("/saved/{doc_id}", response_model=SavedReview)
def get_saved_review(doc_id: UUID):
    review = saved_nda_reviews.get_review(str(doc_id))
    if review is None:
        raise HTTPException(status_code=404, detail="This review is not saved.")
    return review


@router.patch("/saved/{doc_id}/questions", response_model=SavedReviewSummary)
def update_saved_questions(doc_id: UUID, questions: dict[str, str]):
    with document_operation():
        return _update_questions(doc_id, questions)


def _update_questions(doc_id: UUID, questions: dict[str, str]):
    review = get_saved_review(doc_id)
    finding_ids = {finding.id for finding in review.findings}
    if not set(questions) <= finding_ids or any(len(question) > 4_000 for question in questions.values()):
        raise HTTPException(status_code=422, detail="Questions can be up to 4,000 characters each.")
    return saved_nda_reviews.update_questions(str(doc_id), questions)


@router.get("/saved/{doc_id}/pdf")
def get_saved_pdf(doc_id: UUID):
    if not saved_nda_reviews.has_review(str(doc_id)):
        raise HTTPException(status_code=404, detail="This review is not saved.")
    return FileResponse(uploaded_pdf(doc_id), media_type="application/pdf", headers={"Cache-Control": "no-store"})



class AskRequest(BaseModel):
    question: str
    history: list[dict[str, str]] = []
    selection: dict | None = None


class ExplainRequest(BaseModel):
    page: int
    quote: str


@contextmanager
def document_operation():
    if not review_lock.acquire(blocking=False):
        raise HTTPException(status_code=429, detail="A review operation is still running. Try again shortly.")
    try:
        yield
    finally:
        review_lock.release()


@router.get("/{doc_id}/facts", response_model=list[KeyFact])
def key_facts(doc_id: UUID):
    with fitz.open(uploaded_pdf(doc_id)) as pdf:
        facts = extract_facts(pdf)
        duration = extract_comparison_fields(pdf, facts).duration
        return facts + [KeyFact(id="duration", label="Confidentiality duration", **duration.model_dump())]


@router.post("/{doc_id}/ask", response_model=SourceAnswer)
def ask_document(doc_id: UUID, request: AskRequest):
    question = request.question.strip()
    if not 1 <= len(question) <= 600:
        raise HTTPException(status_code=422, detail="Enter a question of 1 to 600 characters.")
    with chat_lock, omit_private_check_logs():
        history = request.history[-6:]
        if any(turn.get('role') not in {'user', 'assistant'} or not isinstance(turn.get('content'), str) or len(turn['content']) > 1400 for turn in history):
            raise HTTPException(status_code=422, detail='Invalid conversation history.')
        selection = request.selection
        if selection and (not isinstance(selection.get('page'), int) or not isinstance(selection.get('text'), str) or len(selection['text']) > 6000):
            raise HTTPException(status_code=422, detail='Invalid selected passage.')
        try:
            return ask_pdf(uploaded_pdf(doc_id), question, str(doc_id), history, selection)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from None


@router.post("/{doc_id}/checks/{check_id}/double-check", response_model=ReportResult)
def wider_check(doc_id: UUID, check_id: str):
    check = CHECKS.get(check_id)
    if check is None:
        raise HTTPException(status_code=404, detail="Unknown NDA checklist item.")
    with document_operation(), omit_private_check_logs():
        result = double_check_pdf(uploaded_pdf(doc_id), check["statement"])
        if result is None:
            raise HTTPException(status_code=503, detail="The wider review could not finish with verified evidence. Try again.")
        return result


@router.post("/{doc_id}/explain")
def explain_quote(doc_id: UUID, request: ExplainRequest):
    quote = request.quote.strip()
    if not 1 <= len(quote) <= 6000:
        raise HTTPException(status_code=422, detail="Select a source excerpt of up to 6,000 characters.")
    with document_operation(), omit_private_check_logs():
        explanation = explain_pdf_quote(uploaded_pdf(doc_id), request.page, quote)
        if explanation is None:
            raise HTTPException(status_code=503, detail="A reliable paraphrase was not available. Use the original wording.")
        return {"explanation": explanation}


@router.delete("/{doc_id}")
def delete_document(doc_id: UUID):
    with document_operation(), chat_lock, omit_private_check_logs():
        try:
            delete_local_document(str(doc_id))
        except Exception:
            raise HTTPException(status_code=503, detail="The deletion could not finish. Some data may remain. Retry.") from None
    return {"deleted": True}
