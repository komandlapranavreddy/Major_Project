import { reviewPdfChecklist, type PdfChecklistTopic } from '@/lib/pdfChecklist';

const topics: readonly PdfChecklistTopic[] = [
  {
    id: 'fees', group: 'Getting paid', label: 'Deposit and project fees',
    match: /\b(?:(?:(?:non[- ]?refundable|upfront|initial) )?deposit|project fee|fixed fee|total (?:project )?(?:fees?|price)|hourly rate|milestone payments?)\b/i,
    question: 'Could you confirm the deposit, project fee, and amount payable at each milestone?',
  },
  {
    id: 'invoices', group: 'Getting paid', label: 'Invoice timing and payment deadline',
    match: /\b(?:net\s*[- ]?\s*\d{1,3}|invoices? (?:are |is )?(?:due|payable)|payment (?:is )?due|due (?:date|within|on receipt)|invoice(?:s|d)?\b.{0,75}\b(?:within|every|issued|submitted|sent|receipt)|(?:business |calendar )?days? (?:of|from|after) (?:receiv(?:ing|ed)|receipt of) (?:a |an |the )?invoice)\b/i,
    question: 'When can I invoice, and which event starts the payment period?',
  },
  {
    id: 'payment-trigger', group: 'Getting paid', label: 'Approvals or other conditions for payment',
    match: /\b(?:(?:payments?|invoices?|remaining balance|milestone fee)\b.{0,90}\b(?:upon|after|subject to|contingent on|conditional on|once|until)\b.{0,50}\b(?:approv\w*|accept\w*|funding|third[- ]party payment|client (?:is paid|has paid|receives))|pay[- ](?:if|when)[- ]paid|(?:client receives|client has received) payment)\b/i,
    question: 'Which approvals or other events must happen before payment, and who confirms when each has happened?',
  },
  {
    id: 'late-payment', group: 'Getting paid', label: 'Late invoices and work pauses',
    match: /\b(?:late (?:fees?|payment|charges?)|overdue (?:payment|balance|invoices?)|past[- ]due invoices?|interest on (?:late |overdue |unpaid )?(?:payments?|invoices?|balances?)|(?:pause|suspend) (?:the )?(?:work|services)\b.{0,65}\b(?:payment|unpaid|invoice))\b/i,
    question: 'What happens if an invoice is overdue, and when can work be paused and restarted?',
  },
  {
    id: 'scope', group: 'Delivering the work', label: 'Deliverables and exclusions',
    match: /\b(?:scope of (?:work|services)|deliverables? (?:include|consist|are|shall|must)|(?:freelancer|contractor|designer|developer|consultant) (?:will|shall) (?:deliver|produce|provide)|out of scope|excluded (?:services|work)|(?:services|work) (?:does |do )?not include)\b/i,
    question: 'Could we confirm which deliverables and file formats are included and what is outside scope?',
  },
  {
    id: 'revisions', group: 'Delivering the work', label: 'Included revisions and change requests',
    match: /\b(?:revision rounds?|rounds? of (?:design )?(?:revisions?|changes?|feedback)|(?:additional|extra|included) revisions?|change (?:requests?|orders?)|written approval\b.{0,55}\b(?:additional work|scope changes)|(?:out[- ]of[- ]scope|additional) work\b.{0,55}\b(?:billed|charged|quoted))\b/i,
    question: 'How many revisions are included, and how will we approve fees and timing for extra work?',
  },
  {
    id: 'acceptance', group: 'Delivering the work', label: 'Review and acceptance of work',
    match: /\b(?:acceptance criteria|acceptance (?:period|deadline)|deemed accepted|sign[- ]off|(?:approve|accept|reject|review)\b.{0,55}\b(?:within|business days)|(?:client|customer)\b.{0,36}\b(?:review|approve|accept|reject)\b.{0,50}\b(?:deliverables?|drafts?|submission|work))\b/i,
    question: 'Who accepts the work, what criteria apply, and what happens if feedback arrives after the review period?',
  },
  {
    id: 'ownership', group: 'Ownership and exit', label: 'Ownership transfer and timing',
    match: /\b(?:(?:ownership|copyright|intellectual property(?: rights)?)\b.{0,62}\b(?:transfer(?:s|red)?|assign(?:s|ed|ment)?|vests?|pass(?:es)?|belongs?|upon full payment)|(?:assigns?|transfers?)\b.{0,52}\b(?:ownership|copyright|all rights|intellectual property)|work (?:made )?for hire|own(?:s|ership of)? (?:the )?final deliverables?)\b/i,
    question: 'Which rights transfer, and on what date or payment event does the transfer take effect?',
  },
  {
    id: 'reuse', group: 'Ownership and exit', label: 'Reusable materials and portfolio rights',
    match: /\b(?:pre[- ]existing (?:materials?|works?|tools?|code|assets?)|background (?:ip|intellectual property|materials?)|reusable (?:code|components?|templates?|materials?)|portfolio (?:use|rights|permission)|(?:showcase|display|use)\b.{0,50}\b(?:portfolio|case stud(?:y|ies)))\b/i,
    question: 'What can I reuse from my existing tools, and when can I show the work in my portfolio?',
  },
  {
    id: 'exit', group: 'Ownership and exit', label: 'Cancellation and payment for completed work',
    match: /\b(?:kill fee|cancellation fee|(?:either party|client|customer) may (?:terminate|cancel)|(?:on|upon|following|after) (?:early )?(?:termination|cancellation)|(?:terminate|cancel)\b.{0,70}\b(?:written notice|days? of notice)|(?:pay(?:ment)?|invoice)\b.{0,60}\b(?:work (?:already )?completed|completed (?:work|milestones?)|work performed (?:to date|before)))\b/i,
    question: 'If the project ends early, what notice is required, and how will completed or in-progress work be paid?',
  },
  {
    id: 'liability', group: 'Ownership and exit', label: 'Responsibility for losses or claims',
    match: /\b(?:indemnif(?:y|ies|ication)|hold harmless|limitation of liability|liability (?:cap|is limited|will not exceed)|consequential damages|third[- ]party claims)\b/i,
    question: 'Could you confirm which losses or claims each party is responsible for and any stated limits?',
  },
];

export function reviewFreelancePdf(file: File | string, signal: AbortSignal) {
  return reviewPdfChecklist(file, signal, topics, 'agreement');
}
