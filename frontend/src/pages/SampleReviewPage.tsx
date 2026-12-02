import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import pdfUrl from '@/assets/sample-nda.pdf?url';
import sample from '@/assets/sample-nda.json';
import revisedUrl from '@/assets/sample-nda-revised.pdf?url';
import comparison from '@/assets/sample-nda-comparison.json';
import { RevisionComparison } from '@/components/RevisionComparison';
import { ReviewWorkspace, type ReviewFinding } from '@/components/ReviewWorkspace';
import { Button } from '@/components/ui/button';
import { localNdaReviewAvailable } from '@/lib/ndaReview';

const findings = sample.findings.map(({ citation, ...finding }) => ({
  ...finding,
  status: finding.status as ReviewFinding['status'],
  citations: citation ? [citation] : [],
}));

export function SampleReviewPage() {
  const [comparing, setComparing] = useState(false);
  return (
    <ReviewWorkspace
      title={sample.title}
      eyebrow="Fictional agreement · Prewritten findings"
      description="See how the agreement matches the checklist, open the source, and collect questions to ask."
      file={pdfUrl}
      findings={findings}
      exportDetails={{ sourceName: 'Sample confidentiality agreement', checklistName: 'Example NDA checklist' }}
      alternateView={comparing ? <RevisionComparison result={comparison} originalFile={pdfUrl} revisedFile={revisedUrl} /> : null}
      actions={
        <>
          <Button type="button" size="sm" variant="outline" onClick={() => setComparing(!comparing)}>
            {comparing ? 'Back to findings' : 'Compare sample drafts'}
          </Button>
          {localNdaReviewAvailable() && (
            <Button asChild size="sm"><Link to="/review/nda">Run the NDA checklist</Link></Button>
          )}
          <Button asChild variant="outline" size="sm">
            <a href={pdfUrl} target="_blank" rel="noreferrer">
              Open sample PDF
              <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
            </a>
          </Button>
        </>
      }
    />
  );
}
