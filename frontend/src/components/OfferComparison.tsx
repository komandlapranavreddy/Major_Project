import { Fragment, useRef, useState } from 'react';
import { ArrowLeftRight, ArrowUp, BookOpen, CircleAlert, Equal } from 'lucide-react';
import { PDFViewer } from '@/components/PDFViewer';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { OfferPdfReview } from '@/lib/offerReview';
import type { ReportCitation } from '@/types';

export interface ComparedOffer extends OfferPdfReview {
  name: string;
  file: File | string;
}

const sides = ['A', 'B'] as const;
type Side = typeof sides[number];
type ComparedOffers = Record<Side, ComparedOffer>;
type Filter = 'all' | ComparisonStatus;
type ComparisonStatus = 'different' | 'same' | 'unverified';

const statusDetails = {
  different: { label: 'Different wording', icon: ArrowLeftRight, color: 'bg-primary/10 text-primary' },
  same: { label: 'Matching wording', icon: Equal, color: 'bg-muted text-muted-foreground' },
  unverified: { label: 'Needs review', icon: CircleAlert, color: 'bg-amber-500/10 text-amber-800 dark:text-amber-300' },
};

const filters: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All topics' },
  { id: 'different', label: 'Different wording' },
  { id: 'unverified', label: 'Needs review' },
];

function compareWording(left: ReportCitation[], right: ReportCitation[]): ComparisonStatus {
  if (!left.length || !right.length) return 'unverified';
  // Ignore PDF line wrapping and the order in which the reader found the passages.
  const wording = (citations: ReportCitation[]) => [...new Set(citations.map(({ text }) => text.replace(/\s+/g, ' ').trim()))].sort();
  const a = wording(left);
  const b = wording(right);
  return a.length === b.length && a.every((text, i) => text === b[i]) ? 'same' : 'different';
}

export function OfferComparison({ offers }: { offers: ComparedOffers }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [source, setSource] = useState<{ side: Side; citation: ReportCitation | null }>({ side: 'A', citation: null });
  const sourceHeading = useRef<HTMLHeadingElement>(null);
  const matrixHeading = useRef<HTMLHeadingElement>(null);
  const lastSourceButton = useRef<HTMLButtonElement>(null);
  const findingsB = new Map(offers.B.findings.map((finding) => [finding.id, finding]));
  const rows = offers.A.findings.map(({ id, group, label, citations }) => {
    const right = findingsB.get(id)?.citations ?? [];
    return { id, group, label, sources: { A: citations, B: right }, status: compareWording(citations, right) };
  });
  const visible = filter === 'all' ? rows : rows.filter(({ status }) => status === filter);

  function openSource(side: Side, citation: ReportCitation, button: HTMLButtonElement) {
    setSource({ side, citation: { ...citation } });
    if (window.matchMedia('(max-width: 1023px)').matches) {
      lastSourceButton.current = button;
      sourceHeading.current?.scrollIntoView({ block: 'start' });
      sourceHeading.current?.focus({ preventScroll: true });
    }
  }

  function returnToTerms() {
    const target = lastSourceButton.current?.isConnected ? lastSourceButton.current : matrixHeading.current;
    target?.scrollIntoView({ block: 'center' });
    target?.focus({ preventScroll: true });
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)]">
      <section aria-labelledby="offer-matrix" className="min-w-0 space-y-4">
        <div>
          <h2 id="offer-matrix" ref={matrixHeading} tabIndex={-1} className="text-lg font-semibold">Terms side by side</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Labels compare the passages shown. Quotes keep their original currency, pay period, and conditions. Check the full letters and any attachments.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2" aria-label="Offers in this comparison">
          {sides.map((side) => (
            <div key={side} className="min-w-0 rounded-xl border border-border/70 bg-muted/40 p-3">
              <p className="text-xs font-medium text-primary">Offer {side}</p>
              <p className="mt-1 break-words text-sm font-semibold">{offers[side].name}</p>
              {offers[side].unreadable.length > 0 && (
                <p className="mt-1 text-xs text-muted-foreground">Little readable text on pages {offers[side].unreadable.join(', ')}.</p>
              )}
            </div>
          ))}
        </div>
        <div role="group" aria-label="Filter comparison" className="flex flex-wrap gap-2">
          {filters.map(({ id, label }) => (
            <Button key={id} type="button" size="sm" variant="outline" aria-pressed={filter === id} onClick={() => setFilter(id)}
              className={cn(filter === id && 'border-primary/60 text-primary')}
            >
              {label} ({id === 'all' ? rows.length : rows.filter(({ status }) => status === id).length})
            </Button>
          ))}
        </div>
        {visible.length === 0 && <p role="status" className="text-sm text-muted-foreground">No topics match this filter.</p>}
        {visible.map(({ id, group, label, sources, status }, index) => {
          const { icon: Icon, label: statusLabel, color } = statusDetails[status];
          return (
            <Fragment key={id}>
              {group && group !== visible[index - 1]?.group && <h3 className="pt-2 text-base font-semibold">{group}</h3>}
              <article className="rounded-2xl border border-border/70 bg-card p-3 sm:p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold sm:text-base">{label}</h4>
                  <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium', color)}>
                    <Icon aria-hidden="true" className="size-3.5" /> {statusLabel}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  {sides.map((side) => (
                    <section key={side} aria-label={`Offer ${side} for ${label}`} className="min-w-0 space-y-3 rounded-xl bg-muted/45 p-2.5 sm:p-3">
                      <p className="text-xs font-semibold text-muted-foreground">Offer {side}</p>
                      {sources[side].length === 0 && <p className="text-sm leading-relaxed text-muted-foreground">Not found in the text we could read.</p>}
                      {sources[side].map((citation) => (
                        <div key={citation.id}>
                          <blockquote className="break-words text-sm leading-relaxed">“{citation.text}”</blockquote>
                          <button type="button" onClick={(event) => openSource(side, citation, event.currentTarget)}
                            aria-label={`View offer ${side} source for ${label}, page ${citation.page}`}
                            aria-pressed={side === source.side && source.citation?.id === citation.id}
                            className="mt-1 inline-flex min-h-8 items-center gap-1 rounded text-xs font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                          >
                            <BookOpen aria-hidden="true" className="size-3 shrink-0" /> Page {citation.page}
                          </button>
                        </div>
                      ))}
                    </section>
                  ))}
                </div>
              </article>
            </Fragment>
          );
        })}
      </section>

      <section aria-labelledby="offer-comparison-source" className="min-w-0 lg:sticky lg:top-5">
        <Button type="button" variant="outline" size="sm" className="mb-3 lg:hidden" onClick={returnToTerms}>
          <ArrowUp aria-hidden="true" className="size-4" /> Back to comparison
        </Button>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="offer-comparison-source" ref={sourceHeading} tabIndex={-1} className="scroll-mt-4 text-lg font-semibold">Source PDF</h2>
          <div role="group" aria-label="PDF to show" className="flex gap-1 rounded-xl border border-border p-1">
            {sides.map((side) => (
              <Button key={side} type="button" variant="ghost" size="sm" aria-pressed={source.side === side}
                onClick={() => setSource({ side, citation: null })}
                className={cn(source.side === side && 'bg-primary/10 text-primary')}
              >Offer {side}</Button>
            ))}
          </div>
        </div>
        <p className="mb-2 break-words text-sm font-medium text-muted-foreground">{offers[source.side].name}</p>
        {source.citation && <blockquote className="mb-3 max-h-32 overflow-y-auto break-words border-l-2 border-primary/40 pl-3 text-sm leading-relaxed">“{source.citation.text}”</blockquote>}
        <div className="h-96 lg:h-[min(42rem,calc(100dvh-10rem))]">
          <PDFViewer key={source.side} file={offers[source.side].file} activeCitation={source.citation} />
        </div>
      </section>
    </div>
  );
}
