import { useRef, useState } from 'react';
import { ArrowLeftRight, BookOpen, CircleAlert, Equal } from 'lucide-react';
import { PDFViewer } from '@/components/PDFViewer';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ReportCitation } from '@/types';
import type { KeyFact } from '@/lib/ndaTools';

const terms = [
  { id: 'duration', label: 'Confidentiality duration' },
  { id: 'start', label: 'When the period starts' },
  { id: 'schedule', label: 'Referenced schedule' },
] as const;

type DraftSide = 'original' | 'revised';
type TermId = typeof terms[number]['id'];
interface ComparisonField {
  value: string | null;
  citation: ReportCitation | null;
  note: string | null;
}
export type ComparisonResult = Record<DraftSide, Record<TermId, ComparisonField> & { facts?: KeyFact[] }>;

const sides = [
  { id: 'original', label: 'Original' },
  { id: 'revised', label: 'Revised' },
] as const;

interface RevisionComparisonProps {
  result: ComparisonResult;
  originalFile: File | string;
  revisedFile: File | string;
}

export function RevisionComparison({ result, originalFile, revisedFile }: RevisionComparisonProps) {
  const [source, setSource] = useState<{ side: DraftSide; citation: ReportCitation | null }>({
    side: 'original', citation: null,
  });
  const sourceHeading = useRef<HTMLHeadingElement>(null);
  const originalFacts = result.original.facts ?? [];
  const revisedFacts = result.revised.facts ?? [];
  const factIds = new Set([...originalFacts, ...revisedFacts].filter(({ value }) => value !== null).map(({ id }) => id));
  const missing: ComparisonField = { value: null, citation: null, note: 'No explicit value was identified.' };
  const rows = [
    ...terms.map(({ id, label }) => ({ id, label, original: result.original[id], revised: result.revised[id] })),
    ...[...factIds].map((id) => {
      const original = originalFacts.find((fact) => fact.id === id);
      const revised = revisedFacts.find((fact) => fact.id === id);
      return { id, label: original?.label ?? revised?.label ?? id, original: original ?? missing, revised: revised ?? missing };
    }),
  ];

  function openSource(side: DraftSide, citation: ReportCitation) {
    setSource({ side, citation: { ...citation } });
    if (window.matchMedia('(max-width: 1023px)').matches) {
      sourceHeading.current?.scrollIntoView({ block: 'start' });
      sourceHeading.current?.focus({ preventScroll: true });
    }
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)]">
      <section aria-labelledby="comparison-heading" className="min-w-0 space-y-4">
        <div>
          <h2 id="comparison-heading" className="text-lg font-semibold">Revision comparison</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Compare extracted terms and open their wording in either draft.</p>
        </div>
        {rows.map(({ id, label, original, revised }) => {
          const needsReview = Boolean(original.note || revised.note || original.value === null || revised.value === null);
          const changed = !needsReview && original.value !== revised.value;
          const Icon = needsReview ? CircleAlert : changed ? ArrowLeftRight : Equal;
          const status = needsReview ? 'Needs review' : changed ? 'Changed' : 'Unchanged';

          return (
            <article key={id} className="space-y-4 rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">{label}</h3>
                <span className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
                  needsReview ? 'bg-amber-500/10 text-amber-800 dark:text-amber-300'
                    : changed ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
                )}>
                  <Icon aria-hidden="true" className="h-3.5 w-3.5" />
                  {status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {sides.map(({ id: side, label: sideLabel }) => {
                  const { value, citation, note } = side === 'original' ? original : revised;
                  return (
                    <div key={side} className="min-w-0 rounded-xl bg-muted/40 p-2.5 sm:p-3">
                      <p className="text-xs font-medium text-muted-foreground">{sideLabel}</p>
                      <p className="mt-1 break-words text-sm font-semibold">{value ?? 'Unverified'}</p>
                      {note && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{note}</p>}
                      {citation && (
                        <button
                          type="button"
                          onClick={() => openSource(side, citation)}
                          aria-label={`View ${side} source for ${label}`}
                          className="mt-2 inline-flex items-center gap-1 rounded text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                          <BookOpen aria-hidden="true" className="h-3 w-3 shrink-0" />
                          Page {citation.page}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </article>
          );
        })}
      </section>

      <section aria-labelledby="comparison-source" className="min-w-0 lg:sticky lg:top-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 id="comparison-source" ref={sourceHeading} tabIndex={-1} className="scroll-mt-4 text-lg font-semibold">Draft source</h2>
          <div role="group" aria-label="Draft to show" className="flex gap-1 rounded-xl border border-border p-1">
            {sides.map(({ id, label }) => (
              <Button key={id} type="button" variant="ghost" size="sm" aria-pressed={source.side === id}
                onClick={() => setSource({ side: id, citation: null })}
                className={cn(source.side === id && 'bg-primary/10 text-primary')}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>
        {source.citation && (
          <blockquote className="mb-3 border-l-2 border-primary/40 pl-3 text-sm leading-relaxed">
            “{source.citation.text}”
          </blockquote>
        )}
        <div className="h-[30rem] lg:h-[min(42rem,calc(100dvh-8rem))]">
          <PDFViewer
            key={source.side}
            file={source.side === 'original' ? originalFile : revisedFile}
            activeCitation={source.citation}
          />
        </div>
      </section>
    </div>
  );
}
