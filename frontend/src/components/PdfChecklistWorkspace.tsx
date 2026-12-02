import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { BookOpen, FileText } from 'lucide-react';
import { ReviewWorkspace } from '@/components/ReviewWorkspace';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { PdfChecklistReview } from '@/lib/pdfChecklist';

interface PdfChecklistWorkspaceProps {
  title: string;
  eyebrow: string;
  description: string;
  fileLabel: string;
  submitLabel: string;
  checklistName: string;
  questionTitle: string;
  questionEmailSubject?: string;
  sample: { file: string; name: string; title: string; description: string; button: string };
  readPdf: (source: File | string, signal: AbortSignal) => Promise<PdfChecklistReview>;
  actions?: ReactNode;
  reviewExtras?: (review: PdfChecklistReview, example: boolean) => ReactNode;
}

export function PdfChecklistWorkspace({
  title, eyebrow, description, fileLabel, submitLabel, checklistName, questionTitle, questionEmailSubject, sample, readPdf, actions, reviewExtras,
}: PdfChecklistWorkspaceProps) {
  const [file, setFile] = useState<File | null>(null);
  const [review, setReview] = useState<(PdfChecklistReview & { source: File | string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef<AbortController | null>(null);

  useEffect(() => () => pending.current?.abort(), []);

  async function openFile(source: File | string) {
    if (pending.current) return;
    setError('');
    const request = new AbortController();
    pending.current = request;
    setBusy(true);
    try {
      const result = await readPdf(source, request.signal);
      if (!request.signal.aborted) {
        setReview({ ...result, source });
        setFile(null);
      }
    } catch (failure) {
      if (!request.signal.aborted) setError(failure instanceof Error ? failure.message : 'This PDF could not be read. Try another copy.');
    } finally {
      pending.current = null;
      if (!request.signal.aborted) setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (file) void openFile(file);
  }

  const documentName = review?.source instanceof File ? review.source.name : sample.name;
  const demoLabel = 'Demo, not evaluated';

  return (
    <ReviewWorkspace
      key={review ? 'review' : 'open'}
      title={title}
      eyebrow={eyebrow}
      description={description}
      file={review?.source}
      findings={review?.findings ?? []}
      questionTitle={questionTitle}
      questionEmailSubject={questionEmailSubject}
      actions={(actions || review) && <>
        {actions}
        {review && <Button type="button" variant="outline" onClick={() => setReview(null)}>Clear review</Button>}
      </>}
      exportDetails={review ? {
        sourceName: documentName,
        checklistName: `${checklistName} · ${demoLabel}`,
        note: review.unreadable.length ? `Pages with little readable text: ${review.unreadable.join(', ')}` : `${review.pages}-page PDF`,
      } : undefined}
    >
      {!review ? (
        <section className="mb-6 grid max-w-4xl gap-4 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]" aria-label="Choose a PDF or use the sample">
          <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border/70 bg-card p-5 sm:p-6">
            <div>
              <Badge variant="outline" className="mb-3">{demoLabel}</Badge>
              <label htmlFor="checklist-pdf" className="block text-lg font-semibold">{fileLabel}</label>
              <p id="checklist-pdf-help" className="mt-1 text-sm text-muted-foreground">Your file is read in this browser tab. Use a PDF with selectable text, up to 15 MB and 40 pages.</p>
            </div>
            <input
              id="checklist-pdf" type="file" accept="application/pdf,.pdf" disabled={busy}
              aria-describedby={error ? 'checklist-pdf-help checklist-pdf-error' : 'checklist-pdf-help'} aria-invalid={Boolean(error)}
              className="block w-full min-w-0 text-sm text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-muted file:px-3 file:py-2 file:text-sm file:font-medium file:text-foreground"
              onChange={(event) => { setFile(event.target.files?.[0] ?? null); setError(''); }}
            />
            <Button type="submit" disabled={busy || !file}><FileText aria-hidden="true" className="size-4" /> {submitLabel}</Button>
            {busy && <p role="status" className="text-sm text-muted-foreground">Reading the PDF…</p>}
            {error && <p id="checklist-pdf-error" role="alert" className="text-sm text-destructive">{error}</p>}
          </form>
          <article className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-border/70 bg-muted/40 p-5 sm:p-6">
            <div>
              <h2 className="text-lg font-semibold">{sample.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{sample.description}</p>
            </div>
            <Button type="button" variant="outline" disabled={busy} onClick={() => void openFile(sample.file)}>
              <BookOpen aria-hidden="true" className="size-4" /> {sample.button}
            </Button>
          </article>
        </section>
      ) : (
        <>
          <section aria-label={`${title} summary`} className="mb-6 space-y-2 rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
            <Badge variant="outline">{demoLabel}</Badge>
            <p className="break-words text-sm font-medium">{documentName}</p>
            <p className="text-sm text-muted-foreground">Check the full wording and any referenced attachments before relying on a passage.</p>
            {review.unreadable.length > 0 && (
              <p className="text-sm font-medium">Pages with little or no extractable text: {review.unreadable.join(', ')}.</p>
            )}
          </section>
          {reviewExtras?.(review, typeof review.source === 'string')}
        </>
      )}
    </ReviewWorkspace>
  );
}
