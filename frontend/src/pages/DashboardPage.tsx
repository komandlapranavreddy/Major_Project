import { Link } from 'react-router-dom';
import { ArrowRight, ArrowLeftRight, BriefcaseBusiness, FileSearch, FileText, History, ScrollText } from 'lucide-react';
import { ProductNav } from '@/components/ProductNav';
import { localNdaReviewAvailable } from '@/lib/ndaReview';

const tools = [
  { to: '/review/terms', icon: ScrollText, title: 'Terms & conditions', description: 'Find cancellation, refunds, renewals and data-sharing terms in pasted text.', action: 'Read terms', color: 'text-sky-600 dark:text-sky-300', bg: 'bg-sky-500/10' },
  { to: '/review/offer', icon: BriefcaseBusiness, title: 'Offer letter', description: 'Review pay, bonuses, notice periods and repayment conditions.', action: 'Review an offer', color: 'text-violet-600 dark:text-violet-300', bg: 'bg-violet-500/10' },
  { to: '/review/freelance', icon: FileText, title: 'Freelance agreement', description: 'Find payment deadlines, project scope, ownership and exit terms.', action: 'Review an agreement', color: 'text-emerald-600 dark:text-emerald-300', bg: 'bg-emerald-500/10' },
  { to: '/compare', icon: ArrowLeftRight, title: 'Compare offers', description: 'See the wording from two offer letters side by side.', action: 'Compare offers', color: 'text-amber-600 dark:text-amber-300', bg: 'bg-amber-500/10' },
];

export function DashboardPage() {
  const local = localNdaReviewAvailable();
  return (
    <div className="workspace-backdrop min-h-screen bg-background text-foreground">
      <ProductNav />
      <main className="mx-auto max-w-6xl px-5 pb-16 pt-10 sm:px-8 sm:pt-16">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-primary">YOUR DOCUMENT WORKSPACE</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Understand what you’re agreeing to.</h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">Choose a document to review, explore its wording, and prepare questions before you respond.</p>
        </div>
        <Link to={local ? '/review/nda' : '/review/sample-nda'} className="glass-strong group mt-9 flex flex-col gap-5 rounded-3xl p-6 shadow-sm transition-colors hover:border-primary/40 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-start gap-4"><span className="rounded-2xl bg-primary/15 p-3 text-primary"><FileSearch className="h-6 w-6" /></span><div><h2 className="text-xl font-semibold">{local ? 'Upload an NDA' : 'Explore a sample NDA'}</h2><p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">Check confidentiality terms, inspect source passages, and ask questions about the document.</p></div></div>
          <span className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-primary">{local ? 'Start review' : 'Open sample'} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
        </Link>
        <div className="mt-10 flex items-center justify-between gap-4"><h2 className="text-xl font-semibold">Choose a tool</h2>{local && <Link to="/reviews" className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"><History className="h-4 w-4" /> My reviews</Link>}</div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tools.map(({ to, icon: Icon, title, description, action }) => <Link key={to} to={to} className="glass group flex min-h-56 flex-col rounded-2xl p-5 shadow-sm transition-colors hover:border-primary/40"><span className="w-fit rounded-xl bg-primary/10 p-3 text-primary"><Icon className="h-5 w-5" /></span><h3 className="mt-5 text-base font-semibold">{title}</h3><p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{description}</p><span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">{action}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span></Link>)}
        </div>
        <p className="mt-10 text-xs text-muted-foreground">EdgeLegal is an automated review aid, not a lawyer.</p>
      </main>
    </div>
  );
}
