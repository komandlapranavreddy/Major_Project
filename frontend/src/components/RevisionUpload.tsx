import { useEffect, useRef, useState, type FormEvent } from 'react';
import { RevisionComparison, type ComparisonResult } from '@/components/RevisionComparison';
import { Button } from '@/components/ui/button';
import { API_BASE, documentError } from '@/lib/api';

export interface ComparedRevision {
  file: File;
  result: ComparisonResult;
}

interface RevisionUploadProps {
  docId: string;
  originalFile: File;
  compared: ComparedRevision | null;
  onCompared: (revision: ComparedRevision) => void;
}

export function RevisionUpload({ docId, originalFile, compared, onCompared }: RevisionUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef<AbortController | null>(null);

  useEffect(() => () => pending.current?.abort(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || pending.current) return;
    if (!file.name.toLowerCase().endsWith('.pdf') || file.size === 0 || file.size > 15 * 1024 * 1024) {
      setError('Choose a non-empty PDF of 15 MB or less.');
      return;
    }

    const request = new AbortController();
    pending.current = request;
    setBusy(true);
    setError('');
    try {
      const body = new FormData();
      body.append('revision', file, 'nda-revision.pdf');
      const response = await fetch(`${API_BASE}/nda-review/${docId}/compare`, { method: 'POST', body, signal: request.signal });
      if (!response.ok) throw new Error(await documentError(response, 'Could not compare this revision.'));
      const result: ComparisonResult = await response.json();
      if (!request.signal.aborted) onCompared({ file, result });
    } catch (failure) {
      if (!request.signal.aborted) setError(failure instanceof Error ? failure.message : 'Could not compare this revision.');
    } finally {
      pending.current = null;
      if (!request.signal.aborted) setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="max-w-xl space-y-3 rounded-2xl border border-border/70 bg-card p-5">
        <label htmlFor="nda-revision" className="block font-semibold">{compared ? 'Compare another draft' : 'Upload a revised NDA'}</label>
        <p id="revision-help" className="text-sm leading-relaxed text-muted-foreground">
          Choose a PDF with selectable text. The local server compares extracted terms without sending the revised PDF to an AI provider.
        </p>
        <input
          id="nda-revision"
          type="file"
          accept="application/pdf,.pdf"
          aria-describedby="revision-help"
          disabled={busy}
          className="block w-full min-w-0 text-sm text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-muted file:px-3 file:py-2 file:text-sm file:font-medium file:text-foreground"
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setError('');
          }}
        />
        <Button type="submit" disabled={!file || busy}>{busy ? 'Comparing…' : 'Compare drafts'}</Button>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </form>
      {compared && (
        <RevisionComparison
          key={compared.file.name + compared.file.lastModified}
          result={compared.result}
          originalFile={originalFile}
          revisedFile={compared.file}
        />
      )}
    </div>
  );
}
