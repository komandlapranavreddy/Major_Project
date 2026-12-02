import { createContext } from 'react';
import type { TextCitation } from '@/components/TextSourceViewer';
import type { ReportCitation } from '@/types';

export type ReviewCitation = ReportCitation | TextCitation;
export const ReviewSourceContext = createContext<((citation: ReviewCitation) => void) | null>(null);
