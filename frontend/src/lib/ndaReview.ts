import { API_BASE, documentError } from '@/lib/api';
import type { ReviewFinding } from '@/components/ReviewWorkspace';
import type { ReportResult } from '@/types';

const LOOPBACK = new Set(['127.0.0.1', 'localhost', '[::1]']);

export function localDocumentAccessAvailable() {
  if (!LOOPBACK.has(window.location.hostname)) return false;
  try {
    return LOOPBACK.has(new URL(API_BASE, window.location.origin).hostname);
  } catch {
    return false;
  }
}

export function localNdaReviewAvailable() {
  return import.meta.env.DEV && localDocumentAccessAvailable();
}

export interface NdaCheckItem {
  id: string;
  label: string;
  statement: string;
}

export type ReviewProfile = 'quick' | 'full';

export const reviewProfiles = {
  quick: { label: 'Quick review', count: 8 },
  full: { label: 'Full review', count: 17 },
} satisfies Record<ReviewProfile, { label: string; count: number }>;

export interface ReviewEngine {
  name: string;
  device: string | null;
  loaded: boolean;
}

export async function runNdaFinding(
  docId: string,
  check: NdaCheckItem,
  incomplete: boolean,
  signal: AbortSignal,
  kind: 'checklist' | 'custom' | 'wider' = 'checklist',
): Promise<ReviewFinding> {
  const base = { id: check.id, label: check.label, citations: [] };
  try {
    const baseUrl = `${API_BASE}/nda-review/${encodeURIComponent(docId)}`;
    const response = kind === 'custom'
      ? await fetch(`${baseUrl}/rules/check`, {
        method: 'POST', signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ statement: check.statement }),
      })
      : await fetch(`${baseUrl}/checks/${encodeURIComponent(check.id)}${kind === 'wider' ? '/double-check' : ''}`, { method: 'POST', signal });
    if (!response.ok) {
      const message = response.status === 429
        ? 'Another check is still running. Retry this one when it finishes.'
        : await documentError(response, 'This check could not finish. You can retry it.');
      return { ...base, status: 'failed', summary: message };
    }

    const result: ReportResult = await response.json();
    const engine = result.model ?? 'The model';
    const topic = check.label.toLowerCase();
    const customQuestion = kind === 'custom' ? `Could you clarify this requirement: “${check.statement}”?` : undefined;
    if (result.label === 'NotMentioned') {
      return {
        ...base,
        status: incomplete ? 'needs_evidence' : 'not_found',
        summary: incomplete
          ? 'No answer surfaced in the passages checked. Some pages had no extractable text.'
          : kind === 'wider' ? 'The wider search found no supporting or conflicting wording in the passages it reviewed.'
            : `${engine} found no supporting or conflicting wording in the text it reviewed.`,
        question: customQuestion ?? `Could you point us to the terms covering ${topic}, or confirm whether they need to be added?`,
      };
    }

    if ((result.label !== 'Entailment' && result.label !== 'Contradiction') || !result.cited_clauses.length) {
      return {
        ...base,
        status: 'needs_evidence',
        summary: 'This result has no quote we could verify on the source page.',
        question: customQuestion ?? `Could you point us to the source wording covering ${topic}?`,
      };
    }

    const supported = result.label === 'Entailment';
    return {
      ...base,
      status: supported ? 'possible_support' : 'possible_conflict',
      summary: kind === 'wider' ? 'A wider search returned this possible match. Verify the wording in context.' : kind === 'custom'
        ? `${engine} flagged a possible match in the text it reviewed.`
        : `${engine} flagged a passage that may ${supported ? 'support' : 'conflict with'} this statement: “${check.statement}”`,
      citations: result.cited_clauses.map((citation, index) => ({ ...citation, id: `${check.id}-${index}` })),
      question: customQuestion ?? `Could you clarify how the wording on page ${result.cited_clauses[0].page} applies to ${topic}?`,
    };
  } catch (error) {
    if (signal.aborted) throw error;
    return { ...base, status: 'failed', summary: 'The review server could not be reached. You can retry this check.' };
  }
}

