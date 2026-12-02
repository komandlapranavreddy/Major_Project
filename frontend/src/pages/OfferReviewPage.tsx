import { Link } from 'react-router-dom';
import sampleOffer from '@/assets/sample-offer.pdf';
import { OfferPromiseCheck } from '@/components/OfferPromiseCheck';
import { PdfChecklistWorkspace } from '@/components/PdfChecklistWorkspace';
import { Button } from '@/components/ui/button';
import { reviewOfferPdf } from '@/lib/offerReview';

export function OfferReviewPage() {
  return (
    <PdfChecklistWorkspace
      title="Offer letter review"
      eyebrow="Employment offers"
      description="Check the wording on pay, joining, probation, and leaving. Open the letter at each passage and turn open points into questions for HR."
      fileLabel="Open a PDF offer letter"
      submitLabel="Review offer"
      checklistName="Offer letter checklist"
      questionTitle="Questions for HR"
      readPdf={reviewOfferPdf}
      sample={{
        file: sampleOffer,
        name: 'Northfield Studio · Fictional sample',
        title: 'Try a fictional offer',
        description: 'See how a base salary, a conditional bonus, and a repayment clause appear in one review.',
        button: 'Open sample offer',
      }}
      actions={<Button asChild variant="outline"><Link to="/compare">Compare two offers</Link></Button>}
      reviewExtras={(review, example) => <OfferPromiseCheck review={review} example={example} />}
    />
  );
}
