import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ndaTool, type KeyFact } from '@/lib/ndaTools';
import type { ReportCitation } from '@/types';

interface Props {
  docId: string;
  busy?: boolean;
  onSource: (citation: ReportCitation) => void;
  onAsk: () => void;
  onDeleted: () => void;
}

export function NdaDocumentTools({ docId, busy, onSource, onAsk, onDeleted }: Props) {
  const [tab, setTab] = useState<'facts' | 'delete' | null>(null);
  const [facts, setFacts] = useState<KeyFact[] | null>(null);
  const [operation, setOperation] = useState<'facts' | 'delete' | null>(null);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  async function perform(kind: 'facts' | 'delete', action: (signal: AbortSignal) => Promise<void>) {
    if (request.current || (kind === 'delete' && busy)) return;
    const controller = new AbortController();
    request.current = controller;
    setOperation(kind);
    setError('');
    try {
      await action(controller.signal);
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'The operation could not finish.');
    } finally {
      if (!controller.signal.aborted) setOperation(null);
      request.current = null;
    }
  }

  function openTab(next: 'facts' | 'delete') {
    setError('');
    setTab(tab === next ? null : next);
    if (tab !== next && next === 'facts' && !facts) {
      void perform('facts', async (signal) => setFacts(await ndaTool<KeyFact[]>(docId, '/facts', { signal })));
    }
  }

  function removeDocument() {
    void perform('delete', async (signal) => {
      await ndaTool<{ deleted: boolean }>(docId, '', { method: 'DELETE', signal });
      if (!signal.aborted) onDeleted();
    });
  }

  const locked = operation !== null;

  return (
    <section aria-label="Document tools" className="mb-6 space-y-4 rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" disabled={locked} aria-expanded={tab === 'facts'} onClick={() => openTab('facts')}>Key facts</Button>
        <Button type="button" variant="outline" size="sm" onClick={onAsk}>Ask the document</Button>
        <Button type="button" variant="ghost" size="sm" disabled={locked || busy} aria-expanded={tab === 'delete'} onClick={() => openTab('delete')} className="text-destructive">Delete document data</Button>
      </div>
      {tab === 'facts' && (
        <div>
          <h2 className="mb-2 font-semibold">Key facts</h2>
          <p className="mb-3 text-sm text-muted-foreground">Extracted from explicit wording. Open the source to confirm each value.</p>
          {operation === 'facts' && <p role="status" className="text-sm">Reading the PDF…</p>}
          {facts && (
            <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {facts.map(({ id, label, value, note, citation }) => (
                <div key={id} className="rounded-xl bg-muted/55 p-3 text-sm">
                  <dt className="font-medium">{label}</dt>
                  <dd className="mt-1 break-words text-muted-foreground">{value ?? 'Unverified'}</dd>
                  {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
                  {citation && (
                    <button type="button" className="mt-2 text-xs font-medium text-primary underline" onClick={() => onSource(citation)}>
                      View source · p. {citation.page}
                    </button>
                  )}
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
      {tab === 'delete' && (
        <div className="space-y-3">
          <h2 className="font-semibold">Delete this document from EdgeLegal?</h2>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            This permanently removes the stored PDF, its search index, and saved review data on this computer. Downloaded reports and any records held by external services are outside this deletion.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" className="border-destructive/50 text-destructive" onClick={removeDocument} disabled={locked}>
              {operation === 'delete' ? 'Deleting…' : 'Delete document and review'}
            </Button>
            <Button type="button" variant="ghost" size="sm" disabled={locked} onClick={() => setTab(null)}>Cancel</Button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </section>
  );
}
