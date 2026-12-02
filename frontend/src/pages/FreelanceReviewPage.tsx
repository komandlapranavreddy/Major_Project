import sampleAgreement from '@/assets/sample-freelance-agreement.pdf';
import { PdfChecklistWorkspace } from '@/components/PdfChecklistWorkspace';
import { reviewFreelancePdf } from '@/lib/freelanceReview';

export function FreelanceReviewPage() {
  return (
    <PdfChecklistWorkspace
      title="Freelance agreement review"
      eyebrow="Client contracts"
      description="Find the wording that controls when you get paid, what you owe the client, who owns the work, and what happens if the project ends early. Turn open points into an email draft."
      fileLabel="Open a freelance agreement PDF"
      submitLabel="Review agreement"
      checklistName="Freelance agreement checklist"
      questionTitle="Questions for the client"
      questionEmailSubject="Questions about the project agreement"
      readPdf={reviewFreelancePdf}
      sample={{
        file: sampleAgreement,
        name: 'Alder & Vale · Fictional project agreement',
        title: 'Try a fictional client agreement',
        description: 'Follow a website project from its deposit and approval deadlines to ownership transfer and early cancellation.',
        button: 'Open sample agreement',
      }}
    />
  );
}
