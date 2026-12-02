import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FileUp, LoaderCircle, RotateCcw } from 'lucide-react';
import { NdaWorkspace } from '@/components/NdaWorkspace';
import type { ReviewFinding } from '@/components/ReviewWorkspace';
import { RevisionUpload, type ComparedRevision } from '@/components/RevisionUpload';
import { Button } from '@/components/ui/button';
import { API_BASE, documentError } from '@/lib/api';
import { saveReview, type ReviewQuestions } from '@/lib/savedNdaReviews';
import { reviewProfiles, runNdaFinding, type NdaCheckItem, type ReviewEngine, type ReviewProfile } from '@/lib/ndaReview';
import { elapsedReviewTime, estimateReview, timingReference } from '@/lib/ndaReviewTiming';

interface Checklist {
  name: string;
  version: string;
  checks: NdaCheckItem[];
  quick_check_ids?: string[];
  review_engine?: ReviewEngine;
}

interface Coverage {
  page_count: number;
  unreadable_pages: number[];
  text_characters?: number;
}

interface Review {
  docId: string;
  file: File;
  checklist: Checklist;
  coverage: Coverage;
  profile: ReviewProfile;
}

const maxPdfBytes = 15 * 1024 * 1024;
type Stage =
  | { type: 'uploading' | 'preparing' | 'stopped' | 'complete' }
  | { type: 'checking' | 'stopping' | 'retrying'; topic: string; started: number; cold: boolean };

function stageLabel(stage: Stage) {
  switch (stage.type) {
    case 'uploading': return 'Uploading and indexing PDF';
    case 'preparing': return 'Preparing the first check';
    case 'checking': return `Checking ${stage.topic}`;
    case 'stopping': return 'Finishing the current check before stopping';
    case 'stopped': return 'Review stopped';
    case 'complete': return 'Review complete';
    case 'retrying': return `Checking ${stage.topic}`;
  }
}

function StageLabel({ stage, active }: { stage: Stage; active: boolean }) {
  return (
    <p role="status" className="flex items-center gap-2 text-sm font-medium">
      {active && <LoaderCircle aria-hidden="true" className="h-4 w-4 shrink-0 text-primary motion-safe:animate-spin" />}
      {stageLabel(stage)}
    </p>
  );
}

export function NdaReviewPage() {
  const [file, setFile] = useState<File | null>(null);
  const [profile, setProfile] = useState<ReviewProfile>('quick');
  const [review, setReview] = useState<Review | null>(null);
  const [findings, setFindings] = useState<ReviewFinding[]>([]);
  const [questions, setQuestions] = useState<ReviewQuestions>({});
  const [savedSnapshot, setSavedSnapshot] = useState<{ findings: ReviewFinding[]; questions: ReviewQuestions } | null>(null);
  const [comparing, setComparing] = useState(false);
  const [compared, setCompared] = useState<ComparedRevision | null>(null);
  const [stage, setStage] = useState<Stage | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [clock, setClock] = useState(0);
  const [runStarted, setRunStarted] = useState(0);
  const [warmSamples, setWarmSamples] = useState<number[]>([]);
  const [successfulChecks, setSuccessfulChecks] = useState(0);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [doubleCheckingId, setDoubleCheckingId] = useState<string | null>(null);
  const [doubleCheckError, setDoubleCheckError] = useState<{ id: string; message: string } | null>(null);
  const [deleted, setDeleted] = useState(false);
  const work = useRef<AbortController | null>(null);
  const stopRequested = useRef(false);

  useEffect(() => () => work.current?.abort(), []);

  const running = stage?.type === 'uploading' || stage?.type === 'preparing'
    || stage?.type === 'checking' || stage?.type === 'stopping';

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setClock(performance.now()), 500);
    return () => window.clearInterval(timer);
  }, [running]);

  async function runWork(action: (signal: AbortSignal) => Promise<void>) {
    if (work.current) return;
    const controller = new AbortController();
    work.current = controller;
    setBusy(true);
    setFormError('');
    try {
      await action(controller.signal);
    } catch (error) {
      if (!controller.signal.aborted) {
        setFormError(error instanceof Error ? error.message : 'The review could not start.');
      }
    } finally {
      work.current = null;
      if (!controller.signal.aborted) {
        setBusy(false);
      }
    }
  }

  function startClock() {
    const started = performance.now();
    setRunStarted(started);
    setClock(started);
    return started;
  }

  async function runRemaining(target: Review, completed: number, startedAt: number, signal: AbortSignal) {
    const checks = target.checklist.checks;
    const incomplete = target.coverage.unreadable_pages.length > 0;
    let cold = (completed === 0 || successfulChecks === 0) && target.checklist.review_engine?.loaded !== true;
    for (const check of checks.slice(completed)) {
      if (signal.aborted || stopRequested.current) break;
      const started = performance.now();
      setClock(started);
      setStage({ type: 'checking', topic: check.label, started, cold });
      const finding = await runNdaFinding(target.docId, check, incomplete, signal);
      if (signal.aborted) return;
      const seconds = (performance.now() - started) / 1000;
      if (finding.status !== 'failed') {
        setSuccessfulChecks((current) => current + 1);
        if (!cold) setWarmSamples((current) => [...current.slice(-4), seconds]);
        cold = false;
      }
      completed += 1;
      setFindings((current) => [...current, finding]);
    }
    if (signal.aborted) return;
    const duration = performance.now() - startedAt;
    setElapsed((previous) => previous + duration);
    setStage({ type: completed === checks.length ? 'complete' : 'stopped' });
  }

  async function startReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || work.current) return;
    if (!file.name.toLowerCase().endsWith('.pdf') || file.size > maxPdfBytes || file.size === 0) {
      setFormError('Select a non-empty PDF of 15 MB or less.');
      return;
    }

    setDeleted(false);
    setElapsed(0);
    setSuccessfulChecks(0);
    setWarmSamples([]);
    stopRequested.current = false;
    const startedAt = startClock();
    setStage({ type: 'uploading' });
    await runWork(async (signal) => {
      try {
        const checklistResponse = await fetch(`${API_BASE}/nda-review/checklist`, { signal }).catch(() => null);
        if (!checklistResponse?.ok) {
          throw new Error('The local NDA review server is unavailable. Start the enabled backend and try again.');
        }
        const checklist: Checklist = await checklistResponse.json();
        const checks = profile === 'quick'
          ? checklist.checks.filter(({ id }) => checklist.quick_check_ids?.includes(id))
          : checklist.checks;
        if (checks.length !== reviewProfiles[profile].count) {
          throw new Error('The server returned a different checklist. Update the local backend and try again.');
        }

        const body = new FormData();
        // Use a generic upload name. Keep the original filename in the browser until the user saves.
        body.append('file', file, 'nda-review.pdf');
        const upload = await fetch(`${API_BASE}/upload`, { method: 'POST', body, signal }).catch(() => null);
        if (!upload) throw new Error('The local review server disconnected during upload. Try again.');
        if (!upload.ok) throw new Error(await documentError(upload, 'Could not upload this PDF.'));
        const { doc_id: docId }: { doc_id: string } = await upload.json();

        setStage({ type: 'preparing' });
        const coverageResponse = await fetch(`${API_BASE}/nda-review/${docId}/coverage`, { signal }).catch(() => null);
        if (!coverageResponse?.ok) throw new Error('Could not check which pages contain readable text. Try uploading the PDF again.');
        const coverage: Coverage = await coverageResponse.json();
        const newReview = { docId, file, checklist: { ...checklist, checks }, coverage, profile };
        setReview(newReview);
        await runRemaining(newReview, 0, startedAt, signal);
      } catch (error) {
        if (!signal.aborted) setStage(null);
        throw error;
      }
    });
  }

  function stopReview() {
    if (stage?.type !== 'checking') return;
    stopRequested.current = true;
    setStage({ ...stage, type: 'stopping' });
  }

  function resumeReview() {
    if (!review || work.current || stage?.type !== 'stopped') return;
    stopRequested.current = false;
    const startedAt = startClock();
    void runWork((signal) => runRemaining(review, findings.length, startedAt, signal));
  }

  function retryCheck(id: string) {
    const check = review?.checklist.checks.find((item) => item.id === id);
    if (!review || !check) return;
    void runWork(async (signal) => {
      const previous = stage;
      setStage({ type: 'retrying', topic: check.label, started: performance.now(), cold: false });
      try {
        const result = await runNdaFinding(review.docId, check, review.coverage.unreadable_pages.length > 0, signal);
        if (!signal.aborted) setFindings((current) => current.map((finding) => finding.id === id ? result : finding));
      } finally {
        if (!signal.aborted) setStage(previous);
      }
    });
  }

  function doubleCheck(id: string) {
    const check = review?.checklist.checks.find((item) => item.id === id);
    if (!review || !check || work.current) return;
    setDoubleCheckingId(id);
    setDoubleCheckError(null);
    void runWork(async (signal) => {
      try {
        const result = await runNdaFinding(review.docId, check, review.coverage.unreadable_pages.length > 0, signal, 'wider');
        if (signal.aborted) return;
        if (result.status === 'failed') {
          setDoubleCheckError({ id, message: result.summary ?? 'Double-check failed. Please try again.' });
          return;
        }
        setFindings((current) => current.map((item) => item.id === id ? result : item));
      } finally {
        if (!signal.aborted) setDoubleCheckingId(null);
      }
    });
  }

  function saveCurrentReview() {
    if (!review || findings.length !== review.checklist.checks.length) return;
    void runWork(async (signal) => {
      await saveReview(review.docId, {
        filename: review.file.name,
        checklist_version: review.checklist.version,
        profile: review.profile,
        findings,
        questions,
      }, signal);
      if (!signal.aborted) setSavedSnapshot({ findings, questions });
    });
  }

  function newReview() {
    setFile(null);
    setProfile('quick');
    setDoubleCheckingId(null);
    setDoubleCheckError(null);
    setReview(null);
    setFindings([]);
    setQuestions({});
    setSavedSnapshot(null);
    setComparing(false);
    setCompared(null);
    setFormError('');
    setStage(null);
    setElapsed(0);
  }

  const failed = findings.filter((finding) => finding.status === 'failed').length;
  const isSaved = savedSnapshot?.findings === findings && savedSnapshot.questions === questions;
  const elapsedText = elapsedReviewTime(elapsed + (running ? Math.max(0, clock - runStarted) : 0));
  const total = review?.checklist.checks.length ?? reviewProfiles[profile].count;
  const wait = review && stage?.type === 'checking'
    ? estimateReview(total - findings.length, Math.max(0, clock - stage.started) / 1000,
      successfulChecks, warmSamples, timingReference(review.checklist.review_engine, review.coverage.text_characters), stage.cold)
      ?? 'Estimating time remaining'
    : null;
  const slow = wait === 'This check is taking longer than expected';

  return (
    <NdaWorkspace
      key={review?.docId ?? 'upload'}
      title="NDA checklist review"
      eyebrow="Local development preview"
      description="Run the ContractNLI checklist on a readable PDF, inspect the source passages, and collect questions to ask."
      file={review?.file ?? null}
      findings={findings}
      exportDetails={review ? {
        sourceName: review.file.name,
        checklistName: `${reviewProfiles[review.profile].label} · ${review.checklist.name} · v${review.checklist.version}`,
        note: 'Model-suggested findings need confirmation against the original wording and any exceptions.',
      } : undefined}
      rulesDocument={review ? { docId: review.docId, incomplete: review.coverage.unreadable_pages.length > 0 } : undefined}
      questionDrafts={{ value: questions, onChange: setQuestions }}
      onRetry={retryCheck}
      onDoubleCheck={doubleCheck}
      doubleCheckingId={doubleCheckingId}
      doubleCheckError={doubleCheckError}
      onDocumentDeleted={() => { newReview(); setDeleted(true); }}
      busy={busy}
      actions={
        <>
          {review && (
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setComparing(!comparing)}>
              {comparing ? 'Back to findings' : 'Compare a revision'}
            </Button>
          )}
          <Button asChild variant="outline" size="sm"><Link to="/reviews">My reviews</Link></Button>
          <Button asChild variant="outline" size="sm"><Link to="/review/sample-nda">Try the sample</Link></Button>
        </>
      }
      alternateView={comparing && review ? (
        <RevisionUpload docId={review.docId} originalFile={review.file} compared={compared} onCompared={setCompared} />
      ) : null}
    >
      {!review ? (
        <form onSubmit={startReview} className="mb-6 max-w-xl space-y-4 rounded-2xl border border-border/70 bg-card p-5 sm:p-6">
          {deleted && <p role="status" className="text-sm font-medium">Document and review data deleted from EdgeLegal.</p>}
          <fieldset disabled={busy} className="space-y-2">
            <legend className="mb-2 text-sm font-semibold">Review scope</legend>
            {(Object.keys(reviewProfiles) as ReviewProfile[]).map((value) => (
              <label key={value} className="flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm has-[:checked]:border-primary/60">
                <input type="radio" name="review-profile" checked={profile === value} onChange={() => { setProfile(value); setFormError(''); }} className="accent-primary" />
                {reviewProfiles[value].label} · {reviewProfiles[value].count} checks
              </label>
            ))}
          </fieldset>
          <div>
            <label htmlFor="nda-file" className="block text-sm font-semibold">Upload an NDA PDF</label>
            <p id="nda-upload-help" className="mb-3 mt-1 text-sm text-muted-foreground">Select a PDF with readable text, up to 15 MB.</p>
            <p className="mb-3 text-sm text-muted-foreground">This checklist is designed for confidentiality agreements. For an offer letter, use the Offer letters page in the sidebar.</p>
            <input
              id="nda-file"
              type="file"
              accept="application/pdf,.pdf"
              aria-describedby="nda-upload-help"
              disabled={busy}
              className="block w-full min-w-0 text-sm text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-muted file:px-3 file:py-2 file:text-sm file:font-medium file:text-foreground"
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setFormError('');
              }}
            />
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Use a fictional or redacted document. The local server stores uploads, and some checks send excerpts to Groq.
          </p>
          {running && stage ? (
            <div className="space-y-1 border-t border-border/70 pt-3">
              <StageLabel stage={stage} active />
              <p className="text-sm text-muted-foreground">Elapsed {elapsedText} · Estimating time remaining</p>
            </div>
          ) : (
            <Button type="submit" disabled={!file || busy}>
              <FileUp aria-hidden="true" className="h-4 w-4" />
              Run checklist
            </Button>
          )}
          {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
        </form>
      ) : (
        <section aria-label="Review progress" className="mb-6 space-y-3 rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="break-words font-medium">{review.file.name}</p>
              <p className="text-sm text-muted-foreground">{reviewProfiles[review.profile].label} · {review.coverage.page_count} pages</p>
            </div>
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={newReview}>
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              Review another PDF
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            {stage && <StageLabel stage={stage} active={running || stage.type === 'retrying'} />}
            {stage?.type === 'checking' || stage?.type === 'stopping' ? (
              <Button type="button" size="sm" variant="outline" onClick={stopReview} disabled={stage.type === 'stopping'}>Stop review</Button>
            ) : stage?.type === 'stopped' && (
              <Button type="button" size="sm" disabled={busy} onClick={resumeReview}>Resume review</Button>
            )}
          </div>
          <progress aria-label="Checks finished" aria-valuetext={`${findings.length} of ${total} checks finished`} className="block h-2 w-full overflow-hidden rounded-full bg-muted accent-primary" value={findings.length} max={total} />
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <p>{findings.length} of {total} checks finished</p>
            <p>Elapsed {elapsedText}</p>
            {!slow && wait && <p>{wait}{wait.startsWith('About ') && ' · local estimate'}</p>}
            {slow && <p role="status" className="font-medium text-foreground">{wait}</p>}
          </div>
          {findings.length === total && (
            <p className="text-sm text-muted-foreground">
              {total - failed} successful · {failed} failed{failed > 0 && '. Retry failed items in the findings below.'}
            </p>
          )}
          {review.coverage.unreadable_pages.length > 0 && (
            <p className="text-sm text-muted-foreground">
              No text could be extracted from {review.coverage.unreadable_pages.length === 1 ? 'page' : 'pages'} {review.coverage.unreadable_pages.join(', ')}.
            </p>
          )}
          {running && <p className="text-xs text-muted-foreground">You can read the PDF and ask questions while checks run.</p>}
          {findings.length === review.checklist.checks.length && (
            <div className="flex flex-wrap items-center gap-3 border-t border-border/70 pt-3">
              <Button type="button" size="sm" disabled={busy || isSaved} onClick={saveCurrentReview}>
                {savedSnapshot && !isSaved ? 'Save changes' : 'Save review'}
              </Button>
              {isSaved ? (
                <p role="status" className="text-sm text-muted-foreground">
                  Saved on this computer. <Link to={`/reviews/${review.docId}`} className="font-medium text-primary underline">Open saved review</Link>
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">Save the original PDF, findings, and questions in My reviews.</p>
              )}
            </div>
          )}
          {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
        </section>
      )}
    </NdaWorkspace>
  );
}
