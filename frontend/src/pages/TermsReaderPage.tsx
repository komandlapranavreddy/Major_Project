import { useState, type FormEvent } from 'react';
import { FileText } from 'lucide-react';
import { ReviewWorkspace, type ReviewFinding } from '@/components/ReviewWorkspace';
import { Button } from '@/components/ui/button';
import { exampleTerms, reviewTerms } from '@/lib/termsReview';

const maxLength = 80_000;
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

interface TermsReview {
  id: number;
  text: string;
  findings: ReviewFinding[];
  reviewedOn: string;
  example: boolean;
}

export function TermsReaderPage() {
  const [draft, setDraft] = useState('');
  const [review, setReview] = useState<TermsReview | null>(null);
  const [editing, setEditing] = useState(true);
  const [error, setError] = useState('');

  function runReview(text: string, example = false) {
    const source = text.trim();
    if (!source || /^https?:\/\/\S+$/i.test(source)) {
      setError('Paste the policy text from the page.');
      return;
    }
    if (source.length > maxLength) {
      setError('This text is over 80,000 characters. Choose the sections you want to review.');
      return;
    }
    const findings = reviewTerms(source);
    const reviewedOn = dateFormat.format(new Date());
    setReview((previous) => ({ id: (previous?.id ?? 0) + 1, text: source, findings, reviewedOn, example }));
    setDraft(source);
    setEditing(false);
    setError('');
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    runReview(draft);
  }

  function clearReview() {
    setDraft('');
    setReview(null);
    setEditing(true);
    setError('');
  }

  const topicsWithMatches = review?.findings.filter(({ citations }) => citations.length > 0).length ?? 0;

  return (
    <ReviewWorkspace
      key={review?.id ?? 'paste'}
      title="Terms & Conditions reader"
      eyebrow="Demo, not evaluated"
      description="Paste product terms or a privacy policy to find the wording behind charges, cancellation, data use, and more."
      textSource={review?.text}
      findings={review?.findings ?? []}
      exportDetails={review ? {
        sourceName: review.example ? 'Morrow Notes (fictional subscription terms)' : 'Pasted terms or privacy policy',
        checklistName: 'Terms and privacy checklist',
        reviewedOn: review.reviewedOn,
        note: 'Read each passage in context. Check the current policy for changes and exceptions.',
      } : undefined}
      actions={
        <>
          <Button type="button" variant="outline" size="sm" onClick={() => runReview(exampleTerms, true)}>
            Read fictional example
          </Button>
          {review && (
            <Button type="button" variant="outline" size="sm" onClick={clearReview}>Clear review</Button>
          )}
        </>
      }
    >
      {editing && (
        <form onSubmit={submit} className="mb-6 max-w-3xl space-y-4 rounded-2xl border border-border/70 bg-card p-5 sm:p-6">
          <div>
            <label htmlFor="terms-input" className="block font-semibold">Paste terms or a privacy policy</label>
            <p id="terms-help" className="mt-1 text-sm text-muted-foreground">
              Copy the wording from the product page. The reader processes it in this browser tab.
            </p>
            <textarea
              id="terms-input"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setError('');
              }}
              aria-describedby="terms-help terms-length"
              aria-invalid={Boolean(error)}
              rows={10}
              className="mt-3 block w-full resize-y rounded-xl border border-input bg-background p-3 text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="Paste the original text here"
            />
            <p id="terms-length" className="mt-1 text-xs text-muted-foreground">
              {draft.length.toLocaleString()} of 80,000 characters
            </p>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={!draft.trim()}>
            <FileText aria-hidden="true" className="h-4 w-4" />
            Review text
          </Button>
        </form>
      )}
      {review && (
        <section aria-label="Terms review summary" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card p-4">
          <div>
            <p className="text-sm font-medium">{review.example ? 'Fictional example · ' : ''}Reviewed on {review.reviewedOn}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Relevant wording for {topicsWithMatches} of {review.findings.length} topics. Terms can change. Check the current wording and any exceptions.
            </p>
          </div>
          {!editing && <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}>Edit pasted text</Button>}
        </section>
      )}
    </ReviewWorkspace>
  );
}
