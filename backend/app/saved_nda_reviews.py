"""Persist explicit snapshots of local NDA reviews."""

import json
from typing import Literal

from pydantic import BaseModel, Field, computed_field

from app import history_db
from app.schemas import ReportCitation


ReviewProfile = Literal["quick", "full"]
QUICK_CHECK_IDS = ("nda-1", "nda-3", "nda-4", "nda-7", "nda-8", "nda-12", "nda-16", "nda-19")


class SavedFinding(BaseModel):
    id: str
    label: str
    status: Literal["possible_support", "possible_conflict", "needs_evidence", "not_found", "failed"]
    summary: str
    citations: list[ReportCitation]
    question: str | None = None


class SaveNdaReview(BaseModel):
    filename: str = Field(min_length=1, max_length=255)
    checklist_version: str = Field(min_length=1, max_length=40)
    profile: ReviewProfile = "full"
    findings: list[SavedFinding] = Field(max_length=100)
    questions: dict[str, str] = Field(max_length=100)


class ReviewCoverage(BaseModel):
    page_count: int
    unreadable_pages: list[int]


class SavedReviewSummary(BaseModel):
    id: str
    filename: str
    checklist_name: str
    checklist_version: str
    created_at: str
    updated_at: str
    check_count: int
    failed_count: int

    @computed_field
    @property
    def profile(self) -> ReviewProfile:
        # A validated checklist has a distinct size for each profile.
        # Existing rows were required to have all 17 findings.
        return "quick" if self.check_count == len(QUICK_CHECK_IDS) else "full"


class SavedReview(SavedReviewSummary):
    coverage: ReviewCoverage
    findings: list[SavedFinding]
    questions: dict[str, str]


SUMMARY_COLUMNS = (
    "doc_id AS id, filename, checklist_name, checklist_version, "
    "created_at, updated_at, check_count, failed_count"
)


def save_review(doc_id: str, name: str, review: SaveNdaReview, coverage: ReviewCoverage) -> SavedReviewSummary:
    now = history_db.utc_now()
    snapshot = SavedReview(
        id=doc_id,
        filename=review.filename,
        checklist_name=name,
        checklist_version=review.checklist_version,
        created_at=now,
        updated_at=now,
        check_count=len(review.findings),
        failed_count=sum(item.status == "failed" for item in review.findings),
        coverage=coverage,
        findings=review.findings,
        questions=review.questions,
    )
    payload = snapshot.model_dump_json(include={"coverage", "findings", "questions"})
    with history_db.connect() as conn:
        conn.execute(
            """INSERT INTO saved_nda_reviews
                   (doc_id, filename, checklist_name, checklist_version, created_at, updated_at,
                    check_count, failed_count, snapshot_json)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
               ON CONFLICT(doc_id) DO UPDATE SET
                   filename = excluded.filename,
                   checklist_name = excluded.checklist_name,
                   checklist_version = excluded.checklist_version,
                   updated_at = excluded.updated_at,
                   check_count = excluded.check_count,
                   failed_count = excluded.failed_count,
                   snapshot_json = excluded.snapshot_json""",
            (
                doc_id, snapshot.filename, name, snapshot.checklist_version, now, now,
                snapshot.check_count, snapshot.failed_count, payload,
            ),
        )
        row = conn.execute(
            f"SELECT {SUMMARY_COLUMNS} FROM saved_nda_reviews WHERE doc_id = ?", (doc_id,),
        ).fetchone()
    return SavedReviewSummary(**dict(row))


def list_reviews() -> list[SavedReviewSummary]:
    with history_db.connect() as conn:
        rows = conn.execute(
            f"SELECT {SUMMARY_COLUMNS} FROM saved_nda_reviews ORDER BY updated_at DESC, doc_id DESC",
        ).fetchall()
    return [SavedReviewSummary(**dict(row)) for row in rows]


def get_review(doc_id: str) -> SavedReview | None:
    with history_db.connect() as conn:
        row = conn.execute(
            f"SELECT {SUMMARY_COLUMNS}, snapshot_json FROM saved_nda_reviews WHERE doc_id = ?", (doc_id,),
        ).fetchone()
    if row is None:
        return None
    fields = dict(row)
    payload = json.loads(fields.pop("snapshot_json"))
    return SavedReview(**fields, **payload)


def update_questions(doc_id: str, questions: dict[str, str]) -> SavedReviewSummary:
    # Change only the questions, preserving the original findings and coverage.
    with history_db.connect() as conn:
        conn.execute(
            """UPDATE saved_nda_reviews
               SET snapshot_json = json_set(snapshot_json, '$.questions', json(?)), updated_at = ?
               WHERE doc_id = ?""",
            (json.dumps(questions), history_db.utc_now(), doc_id),
        )
        row = conn.execute(
            f"SELECT {SUMMARY_COLUMNS} FROM saved_nda_reviews WHERE doc_id = ?", (doc_id,),
        ).fetchone()
    return SavedReviewSummary(**dict(row))


def has_review(doc_id: str) -> bool:
    with history_db.connect() as conn:
        return conn.execute("SELECT 1 FROM saved_nda_reviews WHERE doc_id = ?", (doc_id,)).fetchone() is not None
