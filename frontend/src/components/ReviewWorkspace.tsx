import { Fragment, useRef, useState, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { flushSync } from 'react-dom';
import { BookOpen, CircleAlert, CircleCheck, CircleMinus, Copy, MessageSquarePlus, Printer, Search, X } from 'lucide-react';
import { ProductNav } from '@/components/ProductNav';
import { PDFViewer } from '@/components/PDFViewer';
import { GlossaryText } from '@/components/GlossaryText';
import { ClauseExplanation } from '@/components/ClauseExplanation';
import { NdaDocumentTools } from '@/components/NdaDocumentTools';
import { DocumentChat, type DocumentChatHandle } from '@/components/DocumentChat';
import { PrintableReview, type ReviewExportDetails, type ReviewPrintSnapshot } from '@/components/PrintableReview';

import { TextSourceViewer } from '@/components/TextSourceViewer';
import { Button } from '@/components/ui/button';
import { ReviewSourceContext, type ReviewCitation } from '@/lib/reviewSource';
import { cn } from '@/lib/utils';

const statuses = {
  supported: { label: 'Supported', icon: CircleCheck, color: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' },
  conflict: { label: 'Conflicts with checklist', icon: CircleAlert, color: 'bg-red-500/10 text-red-700 dark:text-red-300' },
  possible_support: { label: 'Possible support', icon: Search, color: 'bg-muted text-foreground' },
  possible_conflict: { label: 'Possible conflict', icon: CircleAlert, color: 'bg-amber-500/10 text-amber-800 dark:text-amber-300' },
  needs_evidence: { label: 'Needs more evidence', icon: Search, color: 'bg-amber-500/10 text-amber-800 dark:text-amber-300' },
  relevant_passage: { label: 'Relevant wording', icon: Search, color: 'bg-primary/10 text-primary' },
  not_found: { label: 'Not found', icon: CircleMinus, color: 'bg-muted text-muted-foreground' },
  failed: { label: 'Check failed', icon: CircleAlert, color: 'bg-muted text-muted-foreground' },
};

export interface ReviewFinding {
  id: string;
  label: string;
  group?: string;
  status: keyof typeof statuses;
  summary?: string;
  citations: ReviewCitation[];
  question?: string;
}

export interface ReviewWorkspaceProps {
  title: string;
  eyebrow: string;
  description: string;
  file?: File | string | null;
  textSource?: string;
  findings: ReviewFinding[];
  actions?: ReactNode;
  children?: ReactNode;
  alternateView?: ReactNode;
  onRetry?: (id: string) => void;
  onDoubleCheck?: (id: string) => void;
  doubleCheckingId?: string | null;
  doubleCheckError?: { id: string; message: string } | null;
  documentId?: string;
  documentTools?: { docId: string; onDeleted: () => void };
  busy?: boolean;
  emptyFindingsMessage?: string;
  exportDetails?: ReviewExportDetails;
  questionDrafts?: { value: Record<string, string>; onChange: (value: Record<string, string>) => void };
  questionTitle?: string;
  questionEmailSubject?: string;
}

export function ReviewWorkspace({
  title, eyebrow, description, file, textSource, findings, actions, children, alternateView, onRetry, busy, questionDrafts, emptyFindingsMessage, exportDetails, onDoubleCheck, doubleCheckingId, doubleCheckError, documentId, documentTools, questionTitle = 'Questions to ask', questionEmailSubject,
}: ReviewWorkspaceProps) {
  const [filter, setFilter] = useState<ReviewFinding['status'] | 'all'>('all');
  const [activeCitation, setActiveCitation] = useState<ReviewCitation | null>(null);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [localQuestions, setLocalQuestions] = useState<Record<string, string>>({});
  const questions = questionDrafts?.value ?? localQuestions;
  const setQuestions = questionDrafts?.onChange ?? setLocalQuestions;
  const [copyMessage, setCopyMessage] = useState('');
  const [printSnapshot, setPrintSnapshot] = useState<ReviewPrintSnapshot | null>(null);
  const sourceHeading = useRef<HTMLHeadingElement>(null);
  const pdfOpener = useRef<HTMLElement | null>(null);
  const chatInput = useRef<HTMLInputElement>(null);
  const chat = useRef<DocumentChatHandle>(null);
  const [chatPending, setChatPending] = useState(false);
  const selected = findings.filter(({ id }) => id in questions);
  const visible = filter === 'all' ? findings : findings.filter(({ status }) => status === filter);
  const filters = (Object.keys(statuses) as ReviewFinding['status'][]).map((status) => ({ status, count: findings.filter((finding) => finding.status === status).length })).filter(({ count }) => count > 0);

  function showProof(citation: ReviewCitation) {
    setActiveCitation({ ...citation });
    if ('page' in citation && file) {
      openPdf();
      return;
    }
    if (window.matchMedia('(max-width: 1023px)').matches) {
      sourceHeading.current?.scrollIntoView({ block: 'start' });
      sourceHeading.current?.focus({ preventScroll: true });
    }
  }

  function openPdf() {
    pdfOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setPdfOpen(true);
  }

  function toggleQuestion(id: string, question: string) {
    setCopyMessage('');
    const next = { ...questions };
    if (id in next) delete next[id];
    else next[id] = question;
    setQuestions(next);
  }

  const questionList = selected.map(({ id }) => questions[id].trim()).filter(Boolean);
  const emailDraft = questionEmailSubject && questionList.length > 0
    ? `Subject: ${questionEmailSubject}\n\nHi,\n\nThanks for sending the agreement. Could you clarify these points?\n\n${questionList.map((question, index) => `${index + 1}. ${question}`).join('\n\n')}\n\nThank you.`
    : '';

  async function copyQuestions() {
    try {
      await navigator.clipboard.writeText(emailDraft || questionList.join('\n\n'));
      setCopyMessage(emailDraft ? 'Email draft copied.' : 'Questions copied.');
    } catch {
      setCopyMessage(emailDraft ? 'Clipboard unavailable. Open the preview to select and copy the draft.' : 'Clipboard unavailable. You can select and copy the text above.');
    }
  }

  function printReview() {
    if (!exportDetails || busy || !findings.length) return;
    const snapshot: ReviewPrintSnapshot = {
      title,
      context: eyebrow,
      exportedOn: new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date()),
      details: exportDetails,
      findings: findings.map((finding) => ({
        id: finding.id,
        label: finding.label,
        status: statuses[finding.status].label,
        summary: finding.summary,
        sources: finding.citations.map((citation) => ({
          id: citation.id,
          text: citation.text,
          location: 'page' in citation
            ? `PDF · Page ${citation.page}`
            : [citation.section, `Paragraph ${citation.paragraph}`].filter(Boolean).join(' · '),
        })),
      })),
      questions: selected.flatMap(({ id, label }) => {
        const text = questions[id].trim();
        return text ? [{ id, label, text }] : [];
      }),
    };
    // The print dialog snapshots the DOM, so commit the report before opening it.
    flushSync(() => setPrintSnapshot(snapshot));
    window.print();
  }

  return (
    <div className={cn('workspace-backdrop min-h-screen bg-background text-foreground', printSnapshot && 'edgelegal-review-screen-with-report')}>
      <ProductNav />

      <main className="mx-auto max-w-7xl px-4 pb-12 pt-7 sm:px-8 sm:pt-10">
        <div className="mb-7 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-sm font-medium text-primary">{eyebrow}</p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>

        <ReviewSourceContext.Provider value={showProof}>{children}</ReviewSourceContext.Provider>
        {!alternateView && documentTools && (
          <NdaDocumentTools {...documentTools} busy={busy} onSource={showProof} onAsk={() => chatInput.current?.focus()} />
        )}
        {alternateView}
        {(file || textSource) && !alternateView && (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <section aria-labelledby="review-findings" className="min-w-0 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="review-findings" className="text-lg font-semibold">Review findings</h2>
                <div className="flex flex-wrap items-center gap-3">
                  {selected.length > 0 && (
                    <a href="#review-questions" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                      Questions ({selected.length})
                    </a>
                  )}
                  {exportDetails && findings.length > 0 && (
                    <Button type="button" variant="outline" size="sm" disabled={busy} onClick={printReview}>
                      <Printer aria-hidden="true" className="h-4 w-4" />
                      Print / save as PDF
                    </Button>
                  )}
                </div>
              </div>
              {findings.length === 0 && <p className="text-sm text-muted-foreground">{emptyFindingsMessage ?? 'Findings will appear as each check finishes.'}</p>}
              {findings.length > 0 && (
                <div role="group" aria-label="Filter findings" className="flex flex-wrap gap-1.5">
                  <Button type="button" variant="outline" size="sm" aria-pressed={filter === 'all'} className={cn(filter === 'all' && 'border-primary/60 text-primary')} onClick={() => setFilter('all')}>All ({findings.length})</Button>
                  {filters.map(({ status, count }) => <Button key={status} type="button" variant="outline" size="sm" aria-pressed={filter === status}
                    className={cn(filter === status && 'border-primary/60 text-primary')} onClick={() => setFilter(status)}>{statuses[status].label} ({count})</Button>)}
                </div>
              )}
              {filter === 'not_found' && <p className="text-sm text-muted-foreground">No matching wording surfaced in the passages checked. Other wording or missing pages may change the result.</p>}
              {findings.length > 0 && visible.length === 0 && <p role="status" className="text-sm text-muted-foreground">No findings match this filter.</p>}
              {visible.map((finding, index) => {
                const { citations, question, group } = finding;
                const status = statuses[finding.status];
                const StatusIcon = status.icon;
                const FindingHeading = group ? 'h4' : 'h3';
                const isActive = citations.some((citation) => citation.id === activeCitation?.id);
                return (
                  <Fragment key={finding.id}>
                    {group && group !== visible[index - 1]?.group && <h3 className="pt-3 text-base font-semibold">{group}</h3>}
                    <article
                      className={cn('rounded-2xl border bg-card p-4 sm:p-5', isActive ? 'border-primary/70' : 'border-border/70')}
                    >
                      <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium', status.color)}>
                        <StatusIcon aria-hidden="true" className="h-3.5 w-3.5" />
                        {status.label}
                      </span>
                      <FindingHeading className="mt-3 break-words font-semibold">{finding.label}</FindingHeading>
                      {finding.summary && <p className="mt-1 text-sm leading-relaxed text-muted-foreground"><GlossaryText text={finding.summary} /></p>}
                      {citations.map((citation) => (
                        <div key={citation.id} className="mt-3 space-y-2">
                          <blockquote className="max-h-48 overflow-y-auto border-l-2 border-primary/40 pl-3 text-sm leading-relaxed">
                            “<GlossaryText text={citation.text} />”
                          </blockquote>
                          <Button type="button" variant="outline" size="sm" onClick={() => showProof(citation)} aria-pressed={citation.id === activeCitation?.id}>
                            <BookOpen aria-hidden="true" className="h-3.5 w-3.5" />
                            {'start' in citation
                              ? `View source · para. ${citation.paragraph}`
                              : `${citation.bbox ? 'View proof' : 'Open source page'} · p. ${citation.page}`}
                          </Button>
                          <ClauseExplanation quote={citation.text} page={'page' in citation ? citation.page : undefined} docId={documentId} />
                        </div>
                      ))}
                      {question && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="mt-2"
                          aria-pressed={finding.id in questions}
                          onClick={() => toggleQuestion(finding.id, question)}
                        >
                          <MessageSquarePlus aria-hidden="true" className="h-3.5 w-3.5" />
                          {finding.id in questions ? 'Remove question' : 'Add question'}
                        </Button>
                      )}
                      {question && finding.id in questions && (
                        <div className="mt-2 space-y-2 text-sm">
                          <label className="block space-y-1">
                            <span className="font-medium">Question added · edit here</span>
                            <textarea
                              className="block min-h-24 w-full rounded-lg border border-input bg-background p-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              value={questions[finding.id]}
                              maxLength={4000}
                              onChange={(event) => setQuestions({ ...questions, [finding.id]: event.target.value })}
                            />
                          </label>
                          {documentId && (
                            <>
                              <Button type="button" size="sm" variant="outline"
                                disabled={chatPending || !questions[finding.id].trim() || questions[finding.id].trim().length > 600}
                                onClick={() => {
                                  chat.current?.ask(questions[finding.id]);
                                  chatInput.current?.focus();
                                }}>
                                Ask chatbot
                              </Button>
                              {questions[finding.id].trim().length > 600 && <p className="text-muted-foreground">Shorten the question to 600 characters to ask the chatbot.</p>}
                            </>
                          )}
                        </div>
                      )}
                      {(finding.status === 'not_found' || finding.status === 'needs_evidence') && onDoubleCheck && (
                        <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => onDoubleCheck(finding.id)} disabled={busy}>
                          {doubleCheckingId === finding.id ? 'Double-checking…' : 'Double-check'}
                        </Button>
                      )}
                      {doubleCheckingId === finding.id && <p role="status" className="mt-2 text-sm text-muted-foreground">Searching more passages. This may take a moment.</p>}
                      {doubleCheckError?.id === finding.id && <p role="alert" className="mt-2 text-sm text-destructive">{doubleCheckError.message}</p>}
                      {finding.status === 'failed' && onRetry && (
                        <Button type="button" variant="outline" size="sm" className="mt-3" disabled={busy} onClick={() => onRetry(finding.id)}>
                          Retry check
                        </Button>
                      )}
                    </article>
                  </Fragment>
                );
              })}

              <section aria-labelledby="review-questions" className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 id="review-questions" className="scroll-mt-4 text-base font-semibold">
                    {questionTitle}{selected.length > 0 && ` (${selected.length})`}
                  </h2>
                  {selected.length > 0 && (
                    <Button type="button" variant="outline" size="sm" disabled={!questionList.length} onClick={copyQuestions}>
                      <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                      {questionEmailSubject ? 'Copy email draft' : 'Copy questions'}
                    </Button>
                  )}
                </div>
                {selected.length === 0 ? (
                  <p className="mt-1 text-sm text-muted-foreground">Add a question from a finding, then edit it here.</p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {selected.map(({ id, label }) => (
                      <label key={id} className="block space-y-1.5 text-sm font-medium">
                        <span>{label}</span>
                        <textarea
                          className="block min-h-24 w-full rounded-lg border border-input bg-background p-2.5 font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          value={questions[id]}
                          maxLength={4000}
                          onChange={(event) => {
                            const value = event.target.value;
                            setCopyMessage('');
                            setQuestions({ ...questions, [id]: value });
                          }}
                        />
                      </label>
                    ))}
                  </div>
                )}
                {emailDraft && (
                  <details className="mt-3 rounded-lg border border-border p-3 text-sm">
                    <summary className="cursor-pointer font-medium">Preview email draft</summary>
                    <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-sm leading-relaxed">{emailDraft}</pre>
                  </details>
                )}
                <p role="status" className={cn('text-sm text-muted-foreground', copyMessage && 'mt-3')}>{copyMessage}</p>
              </section>
            </section>

            <section aria-labelledby="review-source" className="min-w-0 lg:sticky lg:top-5">
              <h2 id="review-source" tabIndex={-1} ref={sourceHeading} className="mb-4 scroll-mt-4 text-lg font-semibold">
                {textSource ? 'Source text' : 'Document and chat'}
              </h2>
              {textSource ? <div className="h-[30rem]"><TextSourceViewer text={textSource} citation={activeCitation && 'start' in activeCitation ? activeCitation : null} /></div> : file && <Button type="button" variant="outline" className="mb-4" onClick={openPdf}><BookOpen className="h-4 w-4" /> View PDF</Button>}
              {documentId && <DocumentChat docId={documentId} selection={activeCitation && 'page' in activeCitation ? activeCitation : null} onSource={showProof} inputRef={chatInput} chatRef={chat} onPendingChange={setChatPending} />}
            </section>
          </div>
        )}

        <p className="mt-6 text-xs text-muted-foreground">EdgeLegal is an automated review aid, not a lawyer.</p>
      </main>
      {file && <Dialog.Root open={pdfOpen} onOpenChange={setPdfOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70" />
          <Dialog.Content
            className="glass-strong fixed inset-2 z-50 flex flex-col rounded-2xl p-3 shadow-2xl sm:inset-6 sm:p-5"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              (pdfOpener.current?.isConnected ? pdfOpener.current : sourceHeading.current)?.focus({ preventScroll: true });
            }}
          >
            <div className="mb-3 flex items-center justify-between gap-3"><Dialog.Title className="text-lg font-semibold">Source document</Dialog.Title><Dialog.Close asChild><Button type="button" variant="outline" size="sm"><X className="h-4 w-4" /> Close</Button></Dialog.Close></div>
            <Dialog.Description className="sr-only">Read the document and use the page and zoom controls. Selected source passages are shown above the PDF.</Dialog.Description>
            {activeCitation && 'page' in activeCitation && <div className="mb-3 max-h-32 overflow-auto rounded-lg border border-amber-400/40 bg-amber-400/10 p-3 text-sm"><p className="font-semibold">Source · page {activeCitation.page}</p><p className="mt-1 whitespace-pre-wrap break-words">{activeCitation.text}</p>{!activeCitation.bbox && <p className="mt-1 text-xs">The exact highlight could not be located. Review the page and quoted text.</p>}</div>}
            <div className="min-h-0 flex-1"><PDFViewer file={file} activeCitation={activeCitation && 'page' in activeCitation ? activeCitation : null} /></div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>}
      {printSnapshot && <PrintableReview snapshot={printSnapshot} />}
    </div>
  );
}
