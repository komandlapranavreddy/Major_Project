import { pdfjs } from 'react-pdf';
import type { ReviewFinding } from '@/components/ReviewWorkspace';
import type { ReportCitation } from '@/types';

interface PdfFinding extends ReviewFinding {
  citations: ReportCitation[];
}

export interface PdfChecklistReview {
  findings: PdfFinding[];
  pages: number;
  unreadable: number[];
}

export interface PdfChecklistTopic {
  id: string;
  group: string;
  label: string;
  match: RegExp;
  question: string;
}

interface PageLine {
  text: string;
  bbox?: number[];
}

interface Passage extends PageLine {
  page: number;
  line: number;
  lineCount: number;
}

function boundingBox(boxes: number[][]) {
  return [
    Math.min(...boxes.map((box) => box[0])), Math.min(...boxes.map((box) => box[1])),
    Math.max(...boxes.map((box) => box[2])), Math.max(...boxes.map((box) => box[3])),
  ];
}

async function readLines(page: Awaited<ReturnType<pdfjs.PDFDocumentProxy['getPage']>>) {
  const content = await page.getTextContent({ disableNormalization: true });
  const viewport = page.getViewport({ scale: 1 });
  const lines: PageLine[] = [];
  let text = '';
  let boxes: number[][] = [];
  let baseline: number | null = null;

  function finishLine() {
    if (text.trim()) lines.push({ text: text.trim(), bbox: boxes.length ? boundingBox(boxes) : undefined });
    text = '';
    boxes = [];
    baseline = null;
  }

  for (const item of content.items) {
    if (!('str' in item)) continue;
    const [, , , , x, y] = item.transform;
    if (item.str.trim()) {
      if (baseline !== null && Math.abs(y - baseline) > Math.max(2, item.height / 3)) finishLine();
      baseline = y;
      if (!viewport.rotation && item.height > 0 && item.width > 0) {
        const [left, bottom, right, top] = viewport.convertToViewportRectangle([x, y - item.height * 0.22, x + item.width, y + item.height * 0.8]);
        boxes.push([left, top, right, bottom]);
      }
    }
    text += item.str;
    if (item.hasEOL) finishLine();
  }
  finishLine();
  return lines;
}

const condition = /\b(?:if|unless|subject to|provided that|discretionary|contingent on)\b/i;

function pagePassages(page: number, lines: PageLine[]): Passage[] {
  return lines.flatMap((line, index) => {
    const single = { ...line, page, line: index, lineCount: 1 };
    const next = lines[index + 1];
    if (!line.bbox || !next?.bbox) return [single];
    const gap = next.bbox[1] - line.bbox[3];
    const wraps = Math.abs(line.bbox[0] - next.bbox[0]) <= 12 && gap >= -3 && gap <= 14;
    if (!wraps || (!/^(?:[a-z]|\d|[₹$€£])/.test(next.text) && !line.text.endsWith(':'))) return [single];

    // Keep the adjacent line when a value or condition continues below the topic.
    return [single, { ...single, text: line.text + '\n' + next.text, bbox: boundingBox([line.bbox, next.bbox]), lineCount: 2 }];
  });
}

function getFindings(passages: Passage[], hasUnreadablePages: boolean, topics: readonly PdfChecklistTopic[], documentLabel: string): PdfFinding[] {
  return topics.map(({ id, group, label, match, question }) => {
    const candidates = passages.flatMap((passage) => {
      const text = passage.text.replace(/\s+/g, ' ');
      if (!match.test(text)) return [];
      const beforeBreak = passage.text.split('\n')[0];
      const nextLine = passage.text.slice(beforeBreak.length + 1);
      // Avoid pulling in a different provision just because it immediately follows.
      if (passage.lineCount > 1 && !match.test(beforeBreak) && match.test(nextLine)) return [];
      const hasContinuation = passage.lineCount > 1 && (!/[.!?]$/.test(beforeBreak) || /^(?:if|unless|provided|subject to)\b/i.test(nextLine));
      if (passage.lineCount > 1 && !hasContinuation) return [];
      const score = 2 * Number(condition.test(text)) + Number(/\d/.test(text)) + Number(hasContinuation);
      return [{ passage, score }];
    }).sort((a, b) => b.score - a.score || a.passage.page - b.passage.page || a.passage.line - b.passage.line);

    const selected: Passage[] = [];
    for (const { passage } of candidates) {
      if (selected.length === 2) break;
      if (selected.some((other) => other.text === passage.text || (other.page === passage.page
        && other.line < passage.line + passage.lineCount && passage.line < other.line + other.lineCount))) continue;
      selected.push(passage);
    }
    const citations: ReportCitation[] = selected.map(({ page, text, bbox, line }) => ({ id: `${id}-${page}-${line}`, page, text, bbox }));
    return {
      id, group, label, citations,
      status: citations.length ? 'relevant_passage' : 'not_found',
      summary: citations.length ? undefined : hasUnreadablePages
        ? 'Not found in the text we could read. Some pages have little or no extractable text.'
        : 'Not found in the text we could read. Check for different wording or referenced attachments.',
      question: citations.length ? `I’m reviewing page ${citations[0].page} of the ${documentLabel}. ${question}` : question,
    };
  });
}

const pdfChecklistLimits = { bytes: 15 * 1024 * 1024, pages: 40 };

export async function reviewPdfChecklist(file: File | string, signal: AbortSignal, topics: readonly PdfChecklistTopic[], documentLabel: string): Promise<PdfChecklistReview> {
  if (typeof file !== 'string' && (!/\.pdf$/i.test(file.name) || !file.size || file.size > pdfChecklistLimits.bytes)) {
    throw new Error('Choose a non-empty PDF of 15 MB or less.');
  }
  const source = typeof file === 'string' ? { url: file } : { data: await file.arrayBuffer() };
  signal.throwIfAborted();
  // The worker reads the selected file's bytes directly. Bundled samples use static asset URLs.
  const task = pdfjs.getDocument({ ...source, isEvalSupported: false });
  const destroy = () => void task.destroy().catch(() => undefined);
  signal.addEventListener('abort', destroy, { once: true });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > pdfChecklistLimits.pages) throw new Error(`Choose a PDF with ${pdfChecklistLimits.pages} pages or fewer.`);
    const passages: Passage[] = [];
    const unreadable: number[] = [];
    for (let page = 1; page <= pdf.numPages; page++) {
      signal.throwIfAborted();
      const lines = await readLines(await pdf.getPage(page));
      if (lines.map(({ text }) => text).join(' ').replace(/\W/g, '').length < 25) unreadable.push(page);
      passages.push(...pagePassages(page, lines));
    }
    if (unreadable.length === pdf.numPages) throw new Error('No usable text was found. Choose a PDF with selectable text or use OCR first.');
    return { findings: getFindings(passages, unreadable.length > 0, topics, documentLabel), pages: pdf.numPages, unreadable };
  } catch (error) {
    if (error instanceof Error && error.name === 'PasswordException') throw new Error('Unlock the PDF first, then open the unlocked copy.');
    if (error instanceof pdfjs.InvalidPDFException) throw new Error('This file could not be read as a PDF. Choose another copy.');
    throw error;
  } finally {
    signal.removeEventListener('abort', destroy);
    if (!signal.aborted) await task.destroy();
  }
}
