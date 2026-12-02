import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { GlossaryText } from '@/components/GlossaryText';
import { jsonRequest, ndaTool, simplifyLocal } from '@/lib/ndaTools';

export function ClauseExplanation({ quote, page, docId }: { quote: string; page?: number; docId?: string }) {
  const [open, setOpen] = useState(false);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);

  async function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    if (explanation !== null || pending.current) return;
    if (!docId || !page) {
      setExplanation(simplifyLocal(quote));
      return;
    }
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await ndaTool<{ explanation: string }>(docId, '/explain', jsonRequest({ quote, page }));
      setExplanation(result.explanation);
    } catch (failure) {
      const simple = simplifyLocal(quote);
      if (simple !== quote) setExplanation(simple);
      else setError(failure instanceof Error ? failure.message : 'A plain-English explanation could not be prepared.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="mt-2">
      <Button type="button" size="sm" variant="ghost" aria-expanded={open} onClick={() => void toggle()}>
        {open ? 'Hide simple words' : 'Simple words'}
      </Button>
      {open && (
        <div className="mt-1 rounded-lg bg-muted/55 p-3 text-sm leading-relaxed">
          {busy && <p role="status">Preparing a plain-English version…</p>}
          {error && <p role="alert">{error}</p>}
          {explanation !== null && (
            <>
              <p className="mb-1 text-xs font-medium text-muted-foreground">Automated simplification · Check the original above</p>
              <p>{explanation === quote ? 'No simpler wording was available. The underlined terms above include definitions.' : <GlossaryText text={explanation} />}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
