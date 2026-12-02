import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowUpRight, FileText } from 'lucide-react';
import { NdaWorkspace } from '@/components/NdaWorkspace';
import { ReviewWorkspace } from '@/components/ReviewWorkspace';
import { RevisionUpload, type ComparedRevision } from '@/components/RevisionUpload';
import { Button } from '@/components/ui/button';
import {
  listSavedReviews, readSavedPdf, readSavedReview, saveReview, updateSavedQuestions,
  type SavedNdaReview,
} from '@/lib/savedNdaReviews';

import { reviewProfiles, runNdaFinding } from '@/lib/ndaReview';

const shortDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

function useSavedData<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ attempt: number; data?: T; error?: string } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ attempt, data });
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setResult({ attempt, error: error instanceof Error ? error.message : 'Could not load this review.' });
        }
      },
    );
    return () => controller.abort();
  }, [attempt, load]);

  return {
    data: result?.attempt === attempt ? result.data : undefined,
    error: result?.attempt === attempt ? result.error : undefined,
    retry: () => setAttempt((current) => current + 1),
  };
}

function LoadState({ error, retry }: { error?: string; retry: () => void }) {
  return (
    <div className="max-w-xl space-y-3 rounded-2xl border border-border/70 bg-card p-5">
      {error ? (
        <>
          <p role="alert" className="text-sm text-destructive">{error}</p>
          <Button type="button" variant="outline" size="sm" onClick={retry}>Retry</Button>
        </>
      ) : (
        <p role="status" className="text-sm text-muted-foreground">Loading saved reviews…</p>
      )}
    </div>
  );
}

export function SavedReviewsPage() {
  const { data, error, retry } = useSavedData(listSavedReviews);
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [onlyFailed, setOnlyFailed] = useState(false);
  const matches = data?.filter((review) =>
    review.filename.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
    && (!onlyFailed || review.failed_count > 0),
  );

  return (
    <ReviewWorkspace
      title="My reviews"
      eyebrow="Local review history"
      description="Reopen a saved NDA to see its source, findings, and questions, or compare it with a revised draft."
      findings={[]}
      actions={
        <>
          <Button asChild variant="outline" size="sm"><Link to="/history">Single-check history</Link></Button>
          <Button asChild size="sm"><Link to="/review/nda">New NDA review</Link></Button>
        </>
      }
    >
      {location.state?.documentDeleted && <p role="status" className="mb-4 text-sm font-medium">Document and review data deleted from EdgeLegal.</p>}
      {!data ? <LoadState error={error} retry={retry} /> : data.length === 0 ? (
        <div className="max-w-xl rounded-2xl border border-border/70 bg-card p-6">
          <h2 className="font-semibold">No saved reviews yet</h2>
          <p className="mt-1 text-sm text-muted-foreground">Run an NDA checklist and select Save review to keep it here.</p>
        </div>
      ) : (
        <section aria-label="Saved NDA reviews" className="max-w-4xl space-y-4">
          <div className="flex flex-wrap items-end gap-4 rounded-2xl border border-border/70 bg-card p-4">
            <label className="min-w-0 flex-1 space-y-1.5 text-sm font-medium">
              <span>Search by filename</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} type="search" className="block w-full rounded-lg border border-input bg-background px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            </label>
            <label className="inline-flex min-h-10 items-center gap-2 text-sm">
              <input type="checkbox" checked={onlyFailed} onChange={(event) => setOnlyFailed(event.target.checked)} className="accent-primary" />
              Has failed checks
            </label>
          </div>
          {matches?.length === 0 && <p role="status" className="text-sm text-muted-foreground">No saved reviews match these filters.</p>}
          <ul className="space-y-3">
            {matches?.map((review) => (
              <li key={review.id}>
                <Link
                  to={`/reviews/${review.id}`}
                  className="flex items-center gap-4 rounded-2xl border border-border/70 bg-card p-4 transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <FileText aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-semibold">{review.filename}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {reviewProfiles[review.profile]?.label ?? 'Full review'} · {review.check_count} checks
                      {review.failed_count > 0 && ` · ${review.failed_count} failed`}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">Saved {shortDate.format(new Date(review.updated_at))}</p>
                  </div>
                  <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </ReviewWorkspace>
  );
}

export function SavedReviewPage() {
  const { id = '' } = useParams<{ id: string }>();
  const load = useCallback(async (signal: AbortSignal) => {
    const review = await readSavedReview(id, signal);
    const pdf = await readSavedPdf(id, signal);
    return { review, pdf };
  }, [id]);
  const { data, error, retry } = useSavedData(load);
  if (data?.review.id === id) return <SavedReviewDetail key={id} review={data.review} pdf={data.pdf} />;

  return (
    <ReviewWorkspace
      title="Saved NDA review"
      eyebrow="Local review history"
      description="Open a saved document and its findings."
      findings={[]}
      actions={<Button asChild variant="outline" size="sm"><Link to="/reviews">My reviews</Link></Button>}
    >
      <LoadState error={error} retry={retry} />
    </ReviewWorkspace>
  );
}

function SavedReviewDetail({ review, pdf }: { review: SavedNdaReview; pdf: File }) {
  const navigate = useNavigate();
  const profile = review.profile ?? 'full';
  const [findings, setFindings] = useState(review.findings);
  const [savedFindings, setSavedFindings] = useState(review.findings);
  const [checking, setChecking] = useState(false);
  const [doubleCheckingId, setDoubleCheckingId] = useState<string | null>(null);
  const [doubleCheckError, setDoubleCheckError] = useState<{ id: string; message: string } | null>(null);
  const [questions, setQuestions] = useState(review.questions);
  const [savedQuestions, setSavedQuestions] = useState(review.questions);
  const [savedAt, setSavedAt] = useState(review.updated_at);
  const [comparison, setComparison] = useState<ComparedRevision | null>(null);
  const [comparing, setComparing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [showReceipt, setShowReceipt] = useState(false);
  const pending = useRef<AbortController | null>(null);

  useEffect(() => () => pending.current?.abort(), []);

  async function saveQuestions() {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setIsSaving(true);
    setError('');
    setShowReceipt(false);
    try {
      const receipt = findings === savedFindings
        ? await updateSavedQuestions(review.id, questions, controller.signal)
        : await saveReview(review.id, {
          filename: review.filename, checklist_version: review.checklist_version, profile, findings, questions,
        }, controller.signal);
      if (!controller.signal.aborted) {
        setSavedQuestions(questions);
        setSavedFindings(findings);
        setSavedAt(receipt.updated_at);
        setShowReceipt(true);
      }
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Could not save the questions.');
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setIsSaving(false);
    }
  }

  function doubleCheck(id: string) {
    const finding = findings.find((item) => item.id === id);
    if (pending.current || !finding) return;
    const controller = new AbortController();
    pending.current = controller;
    setChecking(true);
    setDoubleCheckingId(id);
    setDoubleCheckError(null);
    setError('');
    void runNdaFinding(
      review.id, { id, label: finding.label, statement: '' },
      review.coverage.unreadable_pages.length > 0, controller.signal, 'wider',
    ).then((result) => {
      if (controller.signal.aborted) return;
      if (result.status === 'failed') setDoubleCheckError({ id, message: result.summary ?? 'The wider search could not finish.' });
      else setFindings((current) => current.map((item) => item.id === id ? result : item));
    }).catch(() => {
      if (!controller.signal.aborted) setDoubleCheckError({ id, message: 'Double-check failed. Please try again.' });
    }).finally(() => {
      pending.current = null;
      if (!controller.signal.aborted) {
        setChecking(false);
        setDoubleCheckingId(null);
      }
    });
  }

  return (
    <NdaWorkspace
      title={review.filename}
      eyebrow="Saved NDA review"
      description="Findings from the saved checklist run."
      file={pdf}
      findings={findings}
      busy={isSaving || checking}
      onDoubleCheck={doubleCheck}
      doubleCheckingId={doubleCheckingId}
      doubleCheckError={doubleCheckError}
      onDocumentDeleted={() => navigate('/reviews', { replace: true, state: { documentDeleted: true } })}
      exportDetails={{
        sourceName: review.filename,
        checklistName: `${reviewProfiles[profile].label} · ${review.checklist_name} · v${review.checklist_version}`,
        note: 'Model-suggested findings need confirmation against the original wording and any exceptions.',
      }}
      rulesDocument={{ docId: review.id, incomplete: review.coverage.unreadable_pages.length > 0 }}
      questionDrafts={{ value: questions, onChange: setQuestions }}
      alternateView={comparing ? <RevisionUpload docId={review.id} originalFile={pdf} compared={comparison} onCompared={setComparison} /> : null}
      actions={
        <>
          <Button type="button" variant="outline" size="sm" onClick={() => setComparing(!comparing)}>
            {comparing ? 'Back to findings' : 'Compare a revision'}
          </Button>
          <Button asChild variant="outline" size="sm"><Link to="/reviews">My reviews</Link></Button>
        </>
      }
    >
      <section aria-label="Saved review details" className="mb-6 space-y-2 rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium">
            {reviewProfiles[profile].label} · {review.check_count} checks · {review.coverage.page_count} pages
            {review.failed_count > 0 && ` · ${review.failed_count} failed`}
          </p>
          <Button type="button" size="sm" disabled={isSaving || checking || (questions === savedQuestions && findings === savedFindings)} onClick={saveQuestions}>
            {isSaving ? 'Saving…' : findings !== savedFindings ? 'Save review changes' : 'Save questions'}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">Last saved {shortDate.format(new Date(savedAt))}</p>
        {review.coverage.unreadable_pages.length > 0 && (
          <p className="text-sm text-muted-foreground">Pages with no extractable text: {review.coverage.unreadable_pages.join(', ')}.</p>
        )}
        {checking && <p role="status" className="text-sm text-muted-foreground">Searching more passages…</p>}
        {showReceipt && questions === savedQuestions && findings === savedFindings && <p role="status" className="text-sm text-muted-foreground">Review changes saved.</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </section>
    </NdaWorkspace>
  );
}
