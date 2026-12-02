import { Link } from 'react-router-dom';
import { ReviewWorkspace } from '@/components/ReviewWorkspace';
import { Button } from '@/components/ui/button';

export function PrivacyDataPage() {
  return (
    <ReviewWorkspace
      title="Privacy & data"
      eyebrow="EdgeLegal"
      description="How EdgeLegal handles text and documents in each review mode."
      findings={[]}
      actions={<Button asChild variant="outline" size="sm"><Link to="/review/sample-nda">Open the sample</Link></Button>}
    >
      <section className="grid max-w-4xl gap-4 sm:grid-cols-2" aria-label="Processing and storage">
        <article className="rounded-2xl border border-border/70 bg-card p-5">
          <h2 className="font-semibold">Fictional sample and Terms reader</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">The sample uses bundled fictional PDFs. Pasted terms are processed in your browser tab. Clear review removes the pasted text from that session.</p>
        </article>
        <article className="rounded-2xl border border-border/70 bg-card p-5">
          <h2 className="font-semibold">Offer letter review and comparison</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Your browser reads the selected PDFs and holds the results, questions, and any figures you enter in the open tab. EdgeLegal does not upload the files or send them to a model provider. Use Clear review or Clear comparison to remove the current results. Reports you save and questions you copy are managed separately.</p>
        </article>
        <article className="rounded-2xl border border-border/70 bg-card p-5">
          <h2 className="font-semibold">Freelance agreement review</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">The PDF, findings, and email draft are processed in your browser tab. Clear review removes them from the open review. You can copy your draft to share it yourself.</p>
        </article>
        <article className="rounded-2xl border border-border/70 bg-card p-5">
          <h2 className="font-semibold">Local NDA review</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Live uploads are available on an enabled local server. The server stores the original PDF and search index, plus any review you explicitly save. Some checks, questions, and explanations use Groq with selected source excerpts.</p>
        </article>
        <article className="rounded-2xl border border-border/70 bg-card p-5">
          <h2 className="font-semibold">Deleting a local document</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">The review’s Delete document data control removes the original PDF, its search index, and stored review records. Downloaded reports and any records at external providers are managed separately.</p>
        </article>
        <article className="rounded-2xl border border-border/70 bg-card p-5">
          <h2 className="font-semibold">Rules and revision uploads</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Custom rule text is saved in your browser and can be removed in My Rules. The local server reads revised PDFs for comparison and keeps the comparison in the open review session.</p>
        </article>
      </section>
    </ReviewWorkspace>
  );
}
