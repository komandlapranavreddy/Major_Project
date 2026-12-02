import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeftRight, BookOpen } from 'lucide-react';
import sampleA from '@/assets/sample-offer.pdf';
import sampleB from '@/assets/sample-offer-merrow.pdf';
import { OfferComparison, type ComparedOffer } from '@/components/OfferComparison';
import { ReviewWorkspace } from '@/components/ReviewWorkspace';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { reviewOfferPdf } from '@/lib/offerReview';

const sides = ['A', 'B'] as const;
type Side = typeof sides[number];
type Sources = Record<Side, { file: File | string; name: string }>;
const emptyFiles: Record<Side, File | null> = { A: null, B: null };
const samples: Sources = {
  A: { file: sampleA, name: 'Northfield Studio · Fictional offer' },
  B: { file: sampleB, name: 'Merrow Design · Fictional offer' },
};

function readError(result: PromiseSettledResult<ComparedOffer>) {
  if (result.status === 'fulfilled') return '';
  return result.reason instanceof Error ? result.reason.message : 'This PDF could not be read. Try another copy.';
}

export function OfferComparisonPage() {
  const [files, setFiles] = useState(emptyFiles);
  const [errors, setErrors] = useState({ A: '', B: '' });
  const [offers, setOffers] = useState<Record<Side, ComparedOffer> | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => { if (offers) resultsHeading.current?.focus(); }, [offers]);

  async function compare(sources: Sources) {
    if (pending.current) return;
    const request = new AbortController();
    pending.current = request;
    setBusy(true);
    setErrors({ A: '', B: '' });

    async function read(side: Side): Promise<ComparedOffer> {
      return { ...sources[side], ...await reviewOfferPdf(sources[side].file, request.signal) };
    }

    const [a, b] = await Promise.allSettled([read('A'), read('B')]);
    pending.current = null;
    if (request.signal.aborted) return;
    setBusy(false);
    if (a.status === 'fulfilled' && b.status === 'fulfilled') {
      setOffers({ A: a.value, B: b.value });
      setFiles(emptyFiles);
    } else {
      setErrors({ A: readError(a), B: readError(b) });
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!files.A || !files.B) return;
    void compare({ A: { file: files.A, name: files.A.name }, B: { file: files.B, name: files.B.name } });
  }

  return (
    <ReviewWorkspace
      title="Compare offer letters"
      eyebrow="Employment offers"
      description="Put two offers side by side and see where the wording on pay, deadlines, and leaving differs. Open either PDF to check the context."
      findings={[]}
      actions={offers && <Button type="button" variant="outline" onClick={() => setOffers(null)}>Clear comparison</Button>}
      alternateView={offers && <OfferComparison offers={offers} />}
    >
      <Badge variant="outline" className="mb-4">Demo, not evaluated</Badge>
      {offers ? (
        <h2 ref={resultsHeading} tabIndex={-1} className="sr-only">Offer comparison ready</h2>
      ) : (
        <section className="grid max-w-5xl gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" aria-label="Choose offers to compare">
          <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border/70 bg-card p-5 sm:p-6">
            <div>
              <h2 className="text-lg font-semibold">Open two PDFs</h2>
              <p id="compare-offer-file-help" className="mt-1 text-sm text-muted-foreground">Use PDFs with selectable text, up to 15 MB and 40 pages each. Both files stay in this browser tab.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {sides.map((side) => (
                <div key={side} className="min-w-0 rounded-xl border border-border/70 bg-muted/40 p-3">
                  <label htmlFor={`offer-compare-${side}`} className="mb-2 block text-sm font-semibold">Offer {side} PDF</label>
                  <input id={`offer-compare-${side}`} type="file" accept="application/pdf,.pdf" disabled={busy}
                    aria-describedby={`compare-offer-file-help${errors[side] ? ` compare-offer-error-${side}` : ''}`}
                    aria-invalid={Boolean(errors[side])}
                    className="block w-full min-w-0 text-sm text-muted-foreground file:mr-2 file:rounded-md file:border-0 file:bg-background file:px-2 file:py-1.5 file:text-sm file:font-medium file:text-foreground"
                    onChange={(event) => {
                      const file = event.target.files?.[0] ?? null;
                      setFiles((current) => ({ ...current, [side]: file }));
                      setErrors((current) => ({ ...current, [side]: '' }));
                    }}
                  />
                  {errors[side] && <p id={`compare-offer-error-${side}`} role="alert" className="mt-2 text-sm text-destructive">{errors[side]}</p>}
                </div>
              ))}
            </div>
            <Button type="submit" disabled={busy || !files.A || !files.B}>
              <ArrowLeftRight aria-hidden="true" className="size-4" /> Compare offers
            </Button>
            {busy && <p role="status" className="text-sm text-muted-foreground">Reading both PDFs…</p>}
          </form>
          <article className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-border/70 bg-muted/40 p-5 sm:p-6">
            <div>
              <h2 className="text-lg font-semibold">Try two fictional offers</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Compare Northfield Studio and Merrow Design on base pay, bonus conditions, notice, and repayment.</p>
            </div>
            <Button type="button" variant="outline" disabled={busy} onClick={() => void compare(samples)}>
              <BookOpen aria-hidden="true" className="size-4" /> Compare sample offers
            </Button>
          </article>
        </section>
      )}
    </ReviewWorkspace>
  );
}
