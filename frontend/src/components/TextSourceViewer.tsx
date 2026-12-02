import { useEffect, useRef } from 'react';

export interface TextCitation {
  id: string;
  text: string;
  start: number;
  end: number;
  section: string | null;
  paragraph: number;
}

interface TextSourceViewerProps {
  text: string;
  citation: TextCitation | null;
}

export function TextSourceViewer({ text, citation }: TextSourceViewerProps) {
  const panel = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLElement>(null);
  const match = citation && text.slice(citation.start, citation.end) === citation.text ? citation : null;

  useEffect(() => {
    if (panel.current && mark.current) {
      const panelBounds = panel.current.getBoundingClientRect();
      const highlight = mark.current.getBoundingClientRect();
      panel.current.scrollTop += highlight.top - panelBounds.top - panelBounds.height / 3;
    }
  }, [match]);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card">
      <div className="border-b border-border/70 px-4 py-3 text-sm font-medium">
        {match ? (match.section ?? `Paragraph ${match.paragraph}`) : 'Pasted text'}
      </div>
      <div
        ref={panel}
        role="region"
        aria-label="Pasted source text"
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto p-4 text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:p-6"
      >
        <div className="whitespace-pre-wrap break-words">
          {match ? (
            <>
              {text.slice(0, match.start)}
              <mark ref={mark} className="rounded-sm bg-amber-200 text-amber-950 ring-1 ring-amber-400">{match.text}</mark>
              {text.slice(match.end)}
            </>
          ) : text}
        </div>
      </div>
    </div>
  );
}
