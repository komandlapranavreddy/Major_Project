"""Remove the local product's stored document and review data."""

from contextlib import closing
from pathlib import Path
import sqlite3

from chromadb.errors import NotFoundError

from app import history_db
from app.agent import live_service


def _compact_index() -> None:
    index = Path(live_service.LIVE_CHROMA_DIR) / "chroma.sqlite3"
    if not index.is_file():
        return
    # A collection delete can leave text in SQLite freelist pages. This
    # feature uses the local persistent store, so reclaim those pages too.
    with closing(sqlite3.connect(index, timeout=12, isolation_level=None)) as conn:
        conn.execute("PRAGMA secure_delete = ON")
        conn.execute("VACUUM")
        if conn.execute("PRAGMA journal_mode").fetchone()[0] == "wal":
            if conn.execute("PRAGMA wal_checkpoint(TRUNCATE)").fetchone()[0]:
                raise RuntimeError("Index checkpoint is busy.")


def delete_local_document(doc_id: str) -> None:
    pdf = live_service._uploaded_pdf(doc_id)
    if (Path(live_service.LIVE_CHROMA_DIR) / "chroma.sqlite3").is_file():
        try:
            live_service._get_chroma_client().delete_collection(f"live_{doc_id}")
        except NotFoundError:
            pass
        _compact_index()

    with history_db.connect() as conn:
        conn.execute("PRAGMA secure_delete = ON")
        conn.execute("DELETE FROM saved_nda_reviews WHERE doc_id = ?", (doc_id,))
        conn.execute("DELETE FROM analyses WHERE document_id = ?", (doc_id,))
        conn.execute("DELETE FROM documents WHERE id = ?", (doc_id,))
    with history_db.connect() as conn:
        if conn.execute("PRAGMA journal_mode").fetchone()[0] == "wal":
            if conn.execute("PRAGMA wal_checkpoint(TRUNCATE)").fetchone()[0]:
                raise RuntimeError("Review history checkpoint is busy.")
    pdf.unlink(missing_ok=True)
