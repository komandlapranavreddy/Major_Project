import './PrintableReview.css';

export interface ReviewExportDetails {
  sourceName: string;
  checklistName: string;
  reviewedOn?: string;
  note?: string;
}

export interface ReviewPrintSnapshot {
  title: string;
  context: string;
  exportedOn: string;
  details: ReviewExportDetails;
  findings: {
    id: string;
    label: string;
    status: string;
    summary?: string;
    sources: { id: string; location: string; text: string }[];
  }[];
  questions: { id: string; label: string; text: string }[];
}

export function PrintableReview({ snapshot }: { snapshot: ReviewPrintSnapshot }) {
  const { title, context, exportedOn, details, findings, questions } = snapshot;
  const counts = new Map<string, number>();
  for (const { status } of findings) counts.set(status, (counts.get(status) ?? 0) + 1);

  return (
    <section className="edgelegal-print-report" aria-label="Printable review">
      <header className="edgelegal-print-header">
        <p className="edgelegal-print-brand">EdgeLegal · Review report</p>
        <h1>{title}</h1>
        <p className="edgelegal-print-context">{context}</p>
        <dl className="edgelegal-print-metadata">
          <div><dt>Source</dt><dd>{details.sourceName}</dd></div>
          <div><dt>Checklist</dt><dd>{details.checklistName}</dd></div>
          {details.reviewedOn && <div><dt>Reviewed</dt><dd>{details.reviewedOn}</dd></div>}
          <div><dt>Exported</dt><dd>{exportedOn}</dd></div>
        </dl>
        {details.note && <p className="edgelegal-print-note">{details.note}</p>}
        <p className="edgelegal-print-note">EdgeLegal is an automated review aid, not a lawyer.</p>
      </header>

      <section aria-labelledby="print-findings-heading">
        <h2 id="print-findings-heading">Findings</h2>
        <p className="edgelegal-print-counts">
          {findings.length} total · {[...counts].map(([status, count]) => `${status} (${count})`).join(' · ')}
        </p>
        <ol className="edgelegal-print-findings">
          {findings.map((finding) => (
            <li className="edgelegal-print-finding" key={finding.id}>
              <h3>{finding.label}</h3>
              <p className="edgelegal-print-status">{finding.status}</p>
              {finding.summary && <p className="edgelegal-print-summary">{finding.summary}</p>}
              {finding.sources.map((source) => (
                <figure className="edgelegal-print-quote" key={source.id}>
                  <figcaption>{source.location}</figcaption>
                  <blockquote>{source.text}</blockquote>
                </figure>
              ))}
            </li>
          ))}
        </ol>
      </section>

      {questions.length > 0 && (
        <section className="edgelegal-print-questions" aria-labelledby="print-questions-heading">
          <h2 id="print-questions-heading">Questions to ask</h2>
          <ol>
            {questions.map(({ id, label, text }) => (
              <li key={id}>
                <strong>{label}</strong>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </section>
  );
}
