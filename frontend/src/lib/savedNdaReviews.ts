import { API_BASE } from '@/lib/api';
import type { ReviewFinding } from '@/components/ReviewWorkspace';
import type { ReviewProfile } from '@/lib/ndaReview';

export interface SavedReviewSummary {
  id: string;
  filename: string;
  checklist_name: string;
  checklist_version: string;
  created_at: string;
  updated_at: string;
  check_count: number;
  failed_count: number;
  profile: ReviewProfile;
}

export type ReviewQuestions = Record<string, string>;

export interface SavedNdaReview extends SavedReviewSummary {
  coverage: { page_count: number; unreadable_pages: number[] };
  findings: ReviewFinding[];
  questions: ReviewQuestions;
}

interface SaveReviewSnapshot {
  filename: string;
  checklist_version: string;
  profile: ReviewProfile;
  findings: ReviewFinding[];
  questions: ReviewQuestions;
}

const savedBase = `${API_BASE}/nda-review/saved`;

export async function readSavedPdf(id: string, signal: AbortSignal) {
  const response = await fetch(savedBase + '/' + encodeURIComponent(id) + '/pdf', {
    signal,
    cache: 'no-store',
  });
  if (!response.ok) throw new Error('The original PDF for this review is unavailable.');
  return new File([await response.blob()], 'saved-review.pdf', { type: 'application/pdf' });
}

async function savedRequest<T>(path: string, init: RequestInit, fallback: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(savedBase + path, { ...init, cache: 'no-store' });
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new Error('The local review server could not be reached.');
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(typeof body?.detail === 'string' ? body.detail : fallback);
  }
  return response.json();
}

export function listSavedReviews(signal: AbortSignal) {
  return savedRequest<SavedReviewSummary[]>('', { signal }, 'Could not load saved reviews.');
}

export function readSavedReview(id: string, signal: AbortSignal) {
  return savedRequest<SavedNdaReview>(`/${encodeURIComponent(id)}`, { signal }, 'Could not open this review.');
}

export function saveReview(id: string, snapshot: SaveReviewSnapshot, signal: AbortSignal) {
  return savedRequest<SavedReviewSummary>(`/${encodeURIComponent(id)}`, {
    method: 'PUT',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(snapshot),
  }, 'Could not save this review.');
}

export function updateSavedQuestions(id: string, questions: ReviewQuestions, signal: AbortSignal) {
  return savedRequest<SavedReviewSummary>(`/${encodeURIComponent(id)}/questions`, {
    method: 'PATCH',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(questions),
  }, 'Could not save the updated questions.');
}
