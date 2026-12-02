import { reviewPdfChecklist, type PdfChecklistReview } from '@/lib/pdfChecklist';

export type OfferPdfReview = PdfChecklistReview;

const topics = [
  {
    id: 'fixed-pay', group: 'Pay and benefits', label: 'Base salary and pay frequency',
    match: /\b(?:base (?:salary|pay|compensation)|basic salary|fixed (?:salary|pay|compensation)|annual salary|monthly (?:gross )?salary|gross (?:annual |monthly )?salary)\b/i,
    question: 'Could you confirm my fixed gross pay, the currency, and how often it is paid?',
  },
  {
    id: 'package', group: 'Pay and benefits', label: 'Total package and benefits',
    match: /\b(?:cost to company|CTC|total (?:annual )?(?:compensation|remuneration|package)|benefits (?:include|package)|employer contributions?)\b/i,
    question: 'Could you provide the breakdown of cash pay, employer contributions, and other benefits included in the stated package?',
  },
  {
    id: 'variable', group: 'Pay and benefits', label: 'Bonus and variable pay',
    match: /\b(?:bonus(?:es)?|variable (?:pay|compensation)|commission(?:s)?|performance incentive)\b/i,
    question: 'Which payments depend on performance, eligibility, or continued employment, and when are they paid?',
  },
  {
    id: 'accept-by', group: 'Starting the job', label: 'Acceptance deadline',
    match: /\b(?:accept (?:this|the|your) offer|acceptance deadline|(?:offer|acceptance) (?:expires|is valid|must be received)|(?:sign|return).{0,45}offer.{0,40}\b(?:by|before|within))\b/i,
    question: 'Could you confirm the deadline and how I should accept the offer?',
  },
  {
    id: 'start', group: 'Starting the job', label: 'Start date and work location',
    match: /\b(?:start date|joining date|date of joining|commencement date|employment (?:begins|commences)|work location|based (?:at|in)|work(?:ing)? (?:from home|remotely|on[- ]site)|hybrid work)\b/i,
    question: 'Could you confirm the start date and where I’m expected to work?',
  },
  {
    id: 'conditions', group: 'Starting the job', label: 'Conditions before joining',
    match: /\b(?:background (?:check|verification|screening)|right to work|reference checks?|(?:offer|employment) (?:is )?(?:conditional|contingent|subject to)|subject to (?:verification|satisfactory references|work authorization|medical clearance))\b/i,
    question: 'What needs to be completed before the offer is final, and when will you confirm it?',
  },
  {
    id: 'probation', group: 'Probation and leaving', label: 'Probation and confirmation',
    match: /\b(?:probation(?:ary)?(?: period)?|confirmation of employment)\b/i,
    question: 'How long is probation, and how and when is confirmation communicated?',
  },
  {
    id: 'notice', group: 'Probation and leaving', label: 'Notice and pay in lieu',
    match: /\b(?:notice period|(?:days?|weeks?|months?)(?:[’']| of)? (?:written )?notice|notice of (?:resignation|termination)|pay(?:ment)? in lieu of notice)\b/i,
    question: 'How much notice applies during and after probation, and can either side make a payment instead?',
  },
  {
    id: 'repayment', group: 'Probation and leaving', label: 'Repayment and service commitments',
    match: /\b(?:repay(?:ment|able|s)?|claw[- ]?back|(?:employment|service|training) bond|minimum (?:period of )?service|reimburse.{0,65}\b(?:company|employer|training|relocation)|recover.{0,65}\b(?:bonus|training costs?|relocation))\b/i,
    question: 'What would I have to repay if I leave, when does it apply, and does the amount decrease over time?',
  },
] as const;

export function reviewOfferPdf(file: File | string, signal: AbortSignal): Promise<OfferPdfReview> {
  return reviewPdfChecklist(file, signal, topics, 'offer');
}
