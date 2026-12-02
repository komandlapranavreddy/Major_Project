import { useContext, useState, type FormEvent } from 'react';
import { BookOpen, CircleAlert, CircleCheck, Copy, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { checkOfferPromise, payCurrencies, type OfferPromise } from '@/lib/offerPromise';
import type { OfferPdfReview } from '@/lib/offerReview';
import { ReviewSourceContext } from '@/lib/reviewSource';

const controlClass = 'block min-h-10 w-full min-w-0 rounded-lg border border-input bg-background px-2.5 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary';

const resultLabels = {
  match: { label: 'Figure matches', icon: CircleCheck, color: 'text-emerald-700 dark:text-emerald-300' },
  different: { label: 'Different figure', icon: CircleAlert, color: 'text-amber-800 dark:text-amber-300' },
  unverified: { label: 'Couldn’t verify', icon: Search, color: 'text-muted-foreground' },
};

export function OfferPromiseCheck({ review, example }: {
  review: OfferPdfReview;
  example: boolean;
}) {
  const openSource = useContext(ReviewSourceContext);
  const [kind, setKind] = useState<OfferPromise['kind']>('pay');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<typeof payCurrencies[number]>('INR');
  const [period, setPeriod] = useState<'year' | 'month'>('year');
  const [unit, setUnit] = useState<'days' | 'weeks' | 'months'>('days');
  const [result, setResult] = useState<ReturnType<typeof checkOfferPromise> | null>(null);
  const [error, setError] = useState('');
  const [copyStatus, setCopyStatus] = useState('');

  function clearResult() {
    setError('');
    setResult(null);
    setCopyStatus('');
  }

  function check(promise: OfferPromise) {
    clearResult();
    try {
      setResult(checkOfferPromise(review, promise));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Check the figure you entered.');
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    check(kind === 'pay' ? { kind, amount, currency, period } : { kind, amount, unit });
  }

  function tryExample() {
    setKind('pay');
    setAmount('750,000');
    setCurrency('INR');
    setPeriod('year');
    check({ kind: 'pay', amount: '750,000', currency: 'INR', period: 'year' });
  }

  async function copy(question: string) {
    try {
      await navigator.clipboard.writeText(question);
      setCopyStatus('Question copied.');
    } catch {
      setCopyStatus('Clipboard unavailable. You can select and copy the question.');
    }
  }

  const status = result ? resultLabels[result.status] : null;
  const question = result?.question;
  const pay = kind === 'pay';

  return (
    <details className="mb-6 rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
      <summary className="cursor-pointer rounded text-base font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">Check what HR promised</summary>
      <p className="mb-4 mt-2 text-sm leading-relaxed text-muted-foreground">Compare a figure HR gave you with the letter’s gross base pay or probation length. The check uses explicit amounts and units from the reviewed passages.</p>
      <form onSubmit={submit} onChange={clearResult} className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(10rem,1fr)_minmax(7rem,1fr)_repeat(2,minmax(6rem,0.6fr))_auto]">
        <div className="space-y-1 text-sm font-medium">
          <label htmlFor="promise-term">Term to check</label>
          <select id="promise-term" className={controlClass} value={kind} onChange={(event) => { setKind(event.target.value as OfferPromise['kind']); setAmount(''); }}>
            <option value="pay">Gross base pay</option>
            <option value="probation">Probation length</option>
          </select>
        </div>
        <div className="space-y-1 text-sm font-medium">
          <label htmlFor="promise-amount">{pay ? 'Promised amount' : 'Promised length'}</label>
          <input id="promise-amount" value={amount} onChange={(event) => setAmount(event.target.value)} inputMode={pay ? 'decimal' : 'numeric'}
            maxLength={pay ? 20 : 4} autoComplete="off" className={controlClass} aria-invalid={Boolean(error)}
            aria-describedby={error ? 'offer-promise-error' : undefined} placeholder={pay ? 'e.g. 720,000' : 'e.g. 90'} />
        </div>
        {pay ? (
          <>
            <div className="space-y-1 text-sm font-medium">
              <label htmlFor="promise-currency">Currency</label>
              <select id="promise-currency" className={controlClass} value={currency} onChange={(event) => setCurrency(event.target.value as typeof currency)}>
                {payCurrencies.map((code) => <option key={code}>{code}</option>)}
              </select>
            </div>
            <div className="space-y-1 text-sm font-medium">
              <label htmlFor="promise-pay-period">Pay period</label>
              <select id="promise-pay-period" className={controlClass} value={period} onChange={(event) => setPeriod(event.target.value as typeof period)}>
                <option value="year">Per year</option>
                <option value="month">Per month</option>
              </select>
            </div>
          </>
        ) : (
          <div className="space-y-1 text-sm font-medium">
            <label htmlFor="promise-duration-unit">Duration unit</label>
            <select id="promise-duration-unit" className={controlClass} value={unit} onChange={(event) => setUnit(event.target.value as typeof unit)}>
              <option value="days">Days</option>
              <option value="weeks">Weeks</option>
              <option value="months">Months</option>
            </select>
          </div>
        )}
        <Button type="submit" disabled={!amount.trim()}><Search aria-hidden="true" className="size-4" /> Check promise</Button>
      </form>
      {example && <Button type="button" size="sm" variant="outline" className="mt-3" onClick={tryExample}>Try a sample promise</Button>}
      {error && <p id="offer-promise-error" role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
      {result && status && (
        <section aria-label="Promise check result" className="mt-4 space-y-3 rounded-xl border border-border/70 bg-muted/30 p-3 sm:p-4">
          <div aria-live="polite">
            <h3 className={`flex items-center gap-2 text-sm font-semibold ${status.color}`}><status.icon aria-hidden="true" className="size-4" />{status.label}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{result.explanation}</p>
          </div>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <div className="min-w-0 rounded-lg bg-background p-2.5"><dt className="text-xs text-muted-foreground">What you were told</dt><dd className="mt-1 break-words font-medium">{result.promised}</dd></div>
            <div className="min-w-0 rounded-lg bg-background p-2.5"><dt className="text-xs text-muted-foreground">Figure found in the letter</dt><dd className="mt-1 break-words font-medium">{result.written ?? 'Unverified'}</dd></div>
          </dl>
          {result.citations.map((citation) => (
            <div key={citation.id} className="border-l border-primary/40 pl-3 text-sm">
              <blockquote className="break-words">“{citation.text}”</blockquote>
              {openSource && <button type="button" onClick={() => openSource(citation)} className="mt-1 inline-flex min-h-8 items-center gap-1 text-xs font-medium text-primary underline underline-offset-2">
                <BookOpen aria-hidden="true" className="size-3.5" /> View source · p. {citation.page}
              </button>}
            </div>
          ))}
          {question && (
            <div className="rounded-lg bg-background p-3">
              <h4 className="text-sm font-medium">Question for HR</h4>
              <p className="mt-1 break-words text-sm">{question}</p>
              <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => void copy(question)}>
                <Copy aria-hidden="true" className="size-3.5" /> Copy question for HR
              </Button>
              {copyStatus && <p role="status" className="mt-2 text-xs text-muted-foreground">{copyStatus}</p>}
            </div>
          )}
        </section>
      )}
    </details>
  );
}
