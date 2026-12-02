import { API_BASE } from '@/lib/api';
import type { ReportCitation } from '@/types';

export interface KeyFact {
  id: string;
  label: string;
  value: string | null;
  citation: ReportCitation | null;
  note: string | null;
}

export interface SourceAnswer {
  kind: 'not_found' | 'related' | 'draft_answer';
  answer: string;
  citations: ReportCitation[];
}

export async function ndaTool<T>(docId: string, suffix: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}/nda-review/${encodeURIComponent(docId)}${suffix}`, init);
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(typeof payload?.detail === 'string' ? payload.detail : 'The document tool could not finish. Try again.');
  }
  return response.json();
}

export function jsonRequest(body: object, signal?: AbortSignal): RequestInit {
  return { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal };
}

const substitutions: [RegExp, string][] = [
  [/\bin accordance with\b/gi, 'under'],
  [/\bpursuant to\b/gi, 'under'],
  [/\bprior to\b/gi, 'before'],
  [/\bsubsequent to\b/gi, 'after'],
  [/\bfor the purpose of\b/gi, 'to'],
  [/\bin the event that\b/gi, 'if'],
  [/\bnotwithstanding\b/gi, 'despite'],
  [/\bunremitted\b/gi, 'unpaid'],
  [/\ba period of\b/gi, ''],
  [/\bshall not\b/gi, 'must not'],
  [/\bshall\b/gi, 'must'],
];

export function simplifyLocal(text: string) {
  return substitutions.reduce((source, [pattern, word]) => source.replace(pattern, word), text)
    .replace(/ {2,}/g, ' ').trim();
}
