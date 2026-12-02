import { useEffect, useImperativeHandle, useRef, useState, type FormEvent, type Ref } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { jsonRequest, ndaTool, type SourceAnswer } from '@/lib/ndaTools';
import type { ReportCitation } from '@/types';

type Message = { id: string; question: string; result: SourceAnswer };
export interface DocumentChatHandle {
  ask: (question: string) => void;
}

export function DocumentChat({ docId, selection, onSource, inputRef, chatRef, onPendingChange }: {
  docId: string; selection: ReportCitation | null; onSource: (citation: ReportCitation) => void;
  inputRef: Ref<HTMLInputElement>;
  chatRef: Ref<DocumentChatHandle>;
  onPendingChange: (pending: boolean) => void;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState('');
  const [useSelection, setUseSelection] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  const transcript = useRef<HTMLDivElement>(null);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    const log = transcript.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, pending]);

  async function ask(text: string, selected = false) {
    const value = text.trim();
    if (!value || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    onPendingChange(true);
    setError('');
    const history = messages.slice(-3).flatMap(({ question: previous, result }) => [
      { role: 'user', content: previous }, { role: 'assistant', content: result.answer },
    ]);
    try {
      const result = await ndaTool<SourceAnswer>(docId, '/ask', jsonRequest({
        question: value, history,
        selection: selected && selection ? { page: selection.page, text: selection.text } : null,
      }, controller.signal));
      if (!controller.signal.aborted) {
        setMessages((current) => [...current, { id: crypto.randomUUID(), question: value, result }]);
        setQuestion((draft) => draft.trim() === value ? '' : draft);
        setUseSelection(false);
      }
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Could not answer. Try again.');
    } finally {
      request.current = null;
      if (!controller.signal.aborted) {
        setPending(false);
        onPendingChange(false);
      }
    }
  }

  useImperativeHandle(chatRef, () => ({ ask: (text) => { void ask(text); } }));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(question, useSelection);
  }

  return (
    <section aria-label="Document chatbot" className="flex min-h-[min(27rem,65dvh)] flex-col rounded-2xl border border-border/70 bg-card p-4 sm:p-6 lg:max-h-[calc(100dvh-8rem)]">
      <div className="flex items-center gap-2"><MessageSquare className="h-5 w-5 text-primary" /><h2 className="font-semibold">Ask your document</h2></div>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Questions and selected passages are sent to Groq. Check each answer against its source.</p>
      <div ref={transcript} className="mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto" role="log" aria-label="Chat messages">
        {messages.length === 0 && <div className="space-y-2"><p className="text-sm text-muted-foreground">Ask about deadlines, obligations, or any other wording in your document.</p><div className="flex flex-wrap gap-2">{['How long do confidentiality obligations last?', 'What notice is required?'].map((suggestion) => <Button key={suggestion} type="button" size="sm" variant="outline" className="h-auto whitespace-normal py-2 text-left" disabled={pending} onClick={() => void ask(suggestion)}>{suggestion}</Button>)}</div></div>}
        {messages.map(({ id, question: asked, result }) => <div key={id} className="space-y-2 text-sm">
          <p className="ml-6 rounded-xl bg-primary/10 p-3 break-words">{asked}</p>
          <div className="rounded-xl bg-muted/60 p-3"><p className="whitespace-pre-wrap break-words">{result.answer}</p>
            {result.citations.map((citation) => <button key={citation.id} type="button" onClick={() => onSource({ ...citation, id: `${id}-${citation.id}` })} className="mt-2 mr-2 rounded-md border border-primary/30 px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10">View source · p. {citation.page}</button>)}
            {result.kind !== 'draft_answer' && <p className="mt-3 rounded-lg border border-border p-2 text-xs">Suggested question to the other party: Could you clarify the following and point me to the relevant wording? {asked}</p>}
          </div>
        </div>)}
        {pending && <p role="status" className="text-sm text-muted-foreground">Searching the document…</p>}
      </div>
      {selection && <div className="mt-3 rounded-lg border border-border p-2 text-xs"><p className="font-medium">Selected source · page {selection.page}</p><p className="mt-1 line-clamp-2 text-muted-foreground">{selection.text}</p><Button type="button" size="sm" variant="outline" className="mt-2" disabled={pending} onClick={() => void ask('Explain this selected passage in plain English, preserving its conditions.', true)}>Explain this passage</Button><label className="ml-2 inline-flex items-center gap-1"><input type="checkbox" checked={useSelection} onChange={(event) => setUseSelection(event.target.checked)} /> Use in question</label></div>}
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
      <form onSubmit={submit} className="mt-3 flex gap-2"><label className="sr-only" htmlFor="document-chat-question">Ask a question</label><input ref={inputRef} id="document-chat-question" value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={600} placeholder="Ask a question…" className="min-w-0 flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm" /><Button type="submit" size="sm" disabled={!question.trim() || pending}><Send className="h-4 w-4" /><span className="sr-only">Send question</span></Button></form>
    </section>
  );
}
