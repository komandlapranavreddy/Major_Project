import type { OfferPdfReview } from '@/lib/offerReview';
import type { ReportCitation } from '@/types';

export const payCurrencies = ['INR', 'USD', 'EUR', 'GBP', 'CAD', 'AUD'] as const;
type Currency = typeof payCurrencies[number];
type PayPeriod = 'year' | 'month';
type DurationUnit = 'days' | 'weeks' | 'months';

export type OfferPromise =
  | { kind: 'pay'; amount: string; currency: Currency; period: PayPeriod }
  | { kind: 'probation'; amount: string; unit: DurationUnit };

interface Figure {
  display: string;
  amount: bigint;
  basis: string;
}

interface PromiseResult {
  status: 'match' | 'different' | 'unverified';
  promised: string;
  written?: string;
  explanation: string;
  citations: ReportCitation[];
  question?: string;
}

const currencyCodes = { '₹': 'INR', '€': 'EUR', 'US$': 'USD', 'CA$': 'CAD', 'AU$': 'AUD' } as const;
const currencyToken = '(?:INR|USD|EUR|GBP|CAD|AUD|₹|€|US\\$|CA\\$|AU\\$)';
const amountEnd = '(?![\\w]|[.,]\\S|\\s+\\d|\\s+(?:k|m|b|thousand|million|billion|lakhs?|lacs?|crores?)\\b)';
const payPattern = new RegExp(
  `\\b(?<label>(?:(?:annual|monthly|gross) ){0,3}(?:base|fixed) (?:salary|pay|compensation))\\s*(?:is\\s+|will be\\s+|shall be\\s+|of\\s+|[:=]\\s*)(?:(?<codeBefore>${currencyToken})\\s*)?(?<amount>\\d(?:[\\d,.]*\\d)?)${amountEnd}(?:\\s+(?<codeAfter>${currencyToken})(?![A-Za-z]))?(?<payBasis>(?:\\s+(?:gross|annual(?:ly)?|monthly|per (?:year|month|annum)|a (?:year|month))){0,3})\\b`,
  'gi',
);
const durationPattern = /\bprobation(?:ary)?(?: period)?\s*(?:is\s+|lasts?\s+|will (?:be|last)\s+|shall (?:be|last)\s+|(?:of|for)\s+|:\s*)(?<amount>\d{1,4})\s*(?<unit>days?|weeks?|months?)\b/gi;
const qualifier = /\b(?:if|unless|up to|at least|at most|minimum|maximum|between|subject to|contingent on|extend(?:ed|able|s)?|extension|reduc(?:e|ed|tion)|net|take[- ]home|not guaranteed|provisional|estimated|approximately)\b/i;
const durationRange = /\b\d+(?:\s+(?:days?|weeks?|months?))?\s*(?:\b(?:to|or)\b|[-–—])\s*\d+\s*(?:days?|weeks?|months?)\b/i;
const payRange = new RegExp(`(?:\\d|\\b(?:gross|annual(?:ly)?|year|annum|month(?:ly)?))\\s*(?:\\b(?:to|or)\\b|[-–—])\\s*(?:${currencyToken}\\s*)?\\d`, 'i');
const moneyInput = /^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.\d{1,2})?$/;

function moneyAmount(value: string) {
  if (!moneyInput.test(value) || value.length > 20) return null;
  const [whole, fraction = ''] = value.replaceAll(',', '').split('.');
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
}

function documentPay(text: string): Figure[] {
  return [...text.matchAll(payPattern)].flatMap(({ groups }) => {
    if (!groups) return [];
    const token = (groups.codeBefore ?? groups.codeAfter)?.toUpperCase();
    const currency = token ? currencyCodes[token as keyof typeof currencyCodes] ?? token : null;
    const basisText = groups.label + groups.payBasis;
    const annual = /\b(?:annual(?:ly)?|per year|per annum|a year)\b/i.test(basisText);
    const monthly = /\b(?:monthly|per month|a month)\b/i.test(basisText);
    const amount = moneyAmount(groups.amount);
    if (groups.codeBefore && groups.codeAfter) return [];
    if (!currency || annual === monthly || !/\bgross\b/i.test(basisText) || amount === null) return [];
    const period = annual ? 'year' : 'month';
    return [{ display: `${currency} ${groups.amount} per ${period}`, amount, basis: `${currency}/${period}` }];
  });
}

function documentProbation(text: string): Figure[] {
  return [...text.matchAll(durationPattern)].flatMap(({ groups }) => {
    if (!groups) return [];
    const unit = groups.unit.toLowerCase();
    return [{ display: `${groups.amount} ${unit}`, amount: BigInt(groups.amount), basis: unit.endsWith('s') ? unit : `${unit}s` }];
  });
}

function promisedFigure(input: OfferPromise): Figure {
  const value = input.amount.trim();
  if (input.kind === 'pay') {
    const amount = moneyAmount(value);
    if (amount === null || amount <= 0n) throw new Error('Enter a positive amount, such as 720,000 or 5,000.50.');
    return { amount, display: `${input.currency} ${value} per ${input.period}`, basis: `${input.currency}/${input.period}` };
  }
  if (!/^\d{1,4}$/.test(value) || Number(value) <= 0) throw new Error('Enter a whole number from 1 to 9999.');
  return { amount: BigInt(value), display: `${value} ${input.unit}`, basis: input.unit };
}

export function checkOfferPromise(review: OfferPdfReview, promise: OfferPromise): PromiseResult {
  const expected = promisedFigure(promise);
  const pay = promise.kind === 'pay';
  const topic = pay ? 'gross base pay' : 'probation length';
  const citations = review.findings.find(({ id }) => id === (pay ? 'fixed-pay' : 'probation'))?.citations ?? [];
  const candidates = citations.flatMap((citation) => {
    const text = citation.text.replace(/\s+/g, ' ');
    const qualified = qualifier.test(text) || (pay ? payRange : durationRange).test(text);
    return (pay ? documentPay(text) : documentProbation(text)).map((figure) => ({ figure, citation, qualified }));
  });
  const distinct = new Set(candidates.map(({ figure }) => `${figure.amount}:${figure.basis}`));
  const resultBase = { promised: expected.display, citations };
  const unverified = (explanation: string): PromiseResult => ({
    ...resultBase, status: 'unverified', explanation,
    question: `I was told my ${topic} would be ${expected.display}. Could you confirm the agreed term in writing?`,
  });

  if (!candidates.length) {
    return unverified(pay ? 'The reviewed passages did not give a clear gross base amount with an explicit currency and pay period.'
      : 'The reviewed passages did not give a clear probation length as a number of days, weeks, or months.');
  }
  if (distinct.size > 1 || candidates.some(({ qualified }) => qualified)) {
    return unverified('The passages contain multiple figures, a range, or qualifying wording. Check the clauses together.');
  }

  const { figure, citation } = candidates[0];
  const proof = [...new Set(candidates.map((candidate) => candidate.citation))];
  if (figure.basis !== expected.basis) {
    return { ...unverified(pay ? 'The letter uses a different currency or pay period. Compare figures on the same basis.'
      : 'The letter and the promise give the duration in different units.'), written: figure.display, citations: proof };
  }
  if (figure.amount === expected.amount) {
    return { ...resultBase, status: 'match', written: figure.display, citations: proof, explanation: `The figure shown on page ${citation.page} matches what you entered.` };
  }
  return {
    ...resultBase, status: 'different', written: figure.display, citations: proof,
    explanation: `The figure shown on page ${citation.page} differs from what you entered.`,
    question: `I was told my ${topic} would be ${expected.display}. Page ${citation.page} of the offer states ${figure.display}. Could you confirm the agreed term in writing?`,
  };
}
