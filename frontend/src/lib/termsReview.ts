import type { ReviewFinding } from '@/components/ReviewWorkspace';
import type { TextCitation } from '@/components/TextSourceViewer';

const topics = [
  {
    id: 'cancellation', label: 'Cancellation',
    patterns: [
      /\b(?:cancel|terminate|end)\s+(?:your|the|a|this|my)\s+(?:subscription|plan|membership|trial|account|service)\b/i,
      /\b(?:cancellation|unsubscribe|opt out of renewal|turn off auto[- ]renewal)\b/i,
      /\bcancel\b.{0,70}\b(?:billing|renewal|settings|subscription|membership|trial)\b/i,
    ],
    question: 'How do I cancel, and what is the deadline to avoid another charge?',
  },
  {
    id: 'refunds', label: 'Refunds',
    patterns: [
      /\b(?:refunds?|refund(ed|able)|non[- ]refundable|money[- ]back|credit reversals?)\b/i,
    ],
    question: 'Which payments may be refunded, and how long do I have to ask?',
  },
  {
    id: 'renewal', label: 'Renewal and recurring charges',
    patterns: [
      /\b(?:auto[- ]renew(?:al|s|ed)?|renew(?:s|al|ed)? automatically|automatically renew(?:s|ed)?|recurring (?:billing|charges?|payments?))\b/i,
      /\b(?:charged|billed|charge you|bill you)\b.{0,70}\b(?:every|each|monthly|annually|at the end of|after the trial)\b/i,
      /\b(?:renewal (?:date|period|term)|trial (?:ends|expires))\b/i,
    ],
    question: 'Will the plan renew automatically, and when would my next payment be taken?',
  },
  {
    id: 'sharing', label: 'Third-party data sharing',
    patterns: [
      /\b(?:share|sell|transfer|disclose|provide)\b.{0,70}\b(?:personal (?:data|information)|your (?:data|information))\b/i,
      /\b(?:personal (?:data|information)|your (?:data|information))\b.{0,90}\b(?:third part(?:y|ies)|service providers?|advertis(?:ers|ing partners)|is shared|is sold|disclos(?:ed|ure))\b/i,
      /\b(?:share|sell|disclose)\b.{0,90}\b(?:third part(?:y|ies)|service providers?|advertis(?:ers|ing partners))\b/i,
    ],
    question: 'Who receives my data, for what purpose, and can I opt out?',
  },
  {
    id: 'retention', label: 'Data retention and deletion',
    patterns: [
      /\b(?:retain|retention of|keep|store|delete|erase|remove)\b.{0,90}\b(?:personal (?:data|information)|account (?:data|information)|your (?:data|information)|billing records)\b/i,
      /\b(?:data retention|right to erasure|data deletion)\b/i,
      /\b(?:personal (?:data|information)|your (?:data|information)|billing records)\b.{0,85}\b(?:retained|erased|delet(?:ed|ion)|kept)\b/i,
    ],
    question: 'How long do you keep my data after I close my account, including any backups or billing records?',
  },
  {
    id: 'disputes', label: 'Disputes and arbitration',
    patterns: [
      /\b(?:arbitration|arbitral|small claims court|class action waiver|exclusive jurisdiction)\b/i,
      /\bdisputes?\b.{0,80}\b(?:court|mediati(?:on|ng)|legally binding|resolution|jurisdiction)\b/i,
    ],
    question: 'How would I raise a dispute, and are there deadlines or options to opt out?',
  },
  {
    id: 'liability', label: 'Limits on liability',
    patterns: [
      /\b(?:limitation of liability|liability (?:is limited|cap|will not exceed)|not (?:be )?liable|consequential damages)\b/i,
      /\b(?:liable|liability)\b.{0,70}\b(?:capped|limited to|amount paid|total fees|maximum)\b/i,
    ],
    question: 'What limits apply if I lose money or data, and are there exceptions?',
  },
  {
    id: 'changes', label: 'Changes to the terms',
    patterns: [
      /\b(?:change|modify|amend|update|revise)\s+(?:these|the|our|this)\s+(?:terms|agreement|conditions|policy|privacy policy)\b/i,
      /\b(?:terms|agreement|privacy policy)\b.{0,70}\b(?:may change|may be updated|will notify|new version|material changes)\b/i,
      /\b(?:continued use|acceptance of changes)\b.{0,70}\b(?:acceptance|revised|updated|terms)\b/i,
      /\b(?:notify|notification|notice)\b.{0,90}\b(?:material changes|revised terms|updated terms)\b/i,
    ],
    question: 'How will I be told about changes, and what can I do if I disagree?',
  },
] as const;

interface SourceRange {
  start: number;
  end: number;
  section: string | null;
  paragraph: number;
}

interface Passage extends SourceRange {
  text: string;
}

const shortHeading = /^(?:(?:section\s+)?\d+(?:\.\d+)*[.)]?\s+)?(?:subscription|billing|billing and renewal|renewals?|cancellation|refunds?|privacy|data sharing|data retention|data retention and deletion|dispute resolution|arbitration|limitation of liability|changes to (?:these |the )?terms)\s*:?\s*$/i;

function sourceParagraphs(text: string): SourceRange[] {
  const ranges: SourceRange[] = [];
  let section: string | null = null;
  for (const match of text.matchAll(/[^\r\n]+/g)) {
    const line = match[0].trim();
    if (!line) continue;
    const start = match.index + match[0].indexOf(line);
    const end = start + line.length;
    const heading = line.length <= 70 && shortHeading.test(line);
    if (heading) {
      section = line;
      continue;
    }

    const previous = ranges.at(-1);
    if (previous && previous.section === section && /^[ \t]*\r?\n[ \t]*$/.test(text.slice(previous.end, start))
      && !/^(?:[-•*]|\d+[.)])\s/.test(line)) {
      previous.end = end;
    } else {
      ranges.push({ start, end, section, paragraph: ranges.length + 1 });
    }
  }
  return ranges;
}

function sourcePassages(text: string): Passage[] {
  return sourceParagraphs(text).flatMap((range) => {
    const paragraph = text.slice(range.start, range.end);
    if (paragraph.length <= 560) return [{ ...range, text: paragraph }];

    // Keep exact offsets and combine neighboring sentences for the conditions
    // often written immediately after a cancellation, refund or renewal clause.
    const breaks = [...paragraph.matchAll(/[.!?](?=\s+["“']?[A-Z]|\s*$)/g)].map((match) => match.index + 1);
    if (breaks.at(-1) !== paragraph.length) breaks.push(paragraph.length);
    const passages: Passage[] = [];
    let start = 0;
    for (const [index, end] of breaks.entries()) {
      const nextEnd = breaks[index + 1];
      const groupEnd = nextEnd && nextEnd - start <= 560 ? nextEnd : end;
      const raw = paragraph.slice(start, groupEnd);
      const quote = raw.trim();
      const offset = range.start + start + raw.indexOf(quote);
      if (quote) passages.push({ ...range, start: offset, end: offset + quote.length, text: quote });
      start = end;
    }
    return passages;
  });
}

export function reviewTerms(text: string): ReviewFinding[] {
  const passages = sourcePassages(text);
  return topics.map(({ id, label, patterns, question }) => {
    const matchers = patterns.map((pattern) => new RegExp(pattern.source, pattern.flags + 'g'));
    const ranked = passages
      .map((passage) => {
        const content = passage.text.replace(/\s+/g, ' ');
        const hits = matchers.reduce((score, pattern, index) => {
          const count = Array.from(content.matchAll(pattern)).length;
          return score + Math.min(count, 3) * (patterns.length - index);
        }, 0);
        const includesCondition = /\b(?:unless|except(?:ion)?s?|otherwise|within|only if|subject to)\b/i.test(content);
        // Rank a quote that retains a condition above an equally relevant
        // snippet that stops before it.
        return { passage, score: hits * 2 + (hits > 0 && includesCondition ? 1 : 0) };
      })
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score || a.passage.start - b.passage.start);

    const citations: TextCitation[] = [];
    for (const { passage } of ranked) {
      if (citations.length === 2) break;
      if (citations.some((citation) => citation.text === passage.text || (citation.start < passage.end && passage.start < citation.end))) continue;
      citations.push({ ...passage, id: id + '-' + passage.start });
    }
    return {
      id, label, question, citations,
      status: citations.length ? 'relevant_passage' : 'not_found',
      summary: citations.length
        ? undefined
        : 'No matching passage was found in the supplied text. The topic may be worded differently or covered elsewhere.',
    };
  });
}

export const exampleTerms = [
  'Morrow Notes | Fictional subscription terms',
  '',
  '1. Billing and renewal',
  'Your monthly subscription renews automatically unless you cancel before the next billing date. A free trial converts into a paid plan at the end of the trial unless you cancel first.',
  '',
  '2. Cancellation',
  'You may cancel your subscription in Settings under Billing. Your access continues until the end of the current billing period.',
  '',
  '3. Refunds',
  'We consider refund requests for accidental duplicate charges reported within 14 days. Monthly subscription fees are otherwise non-refundable.',
  '',
  '4. Data sharing',
  'We share your account email with service providers that process payments or send account notifications.',
  '',
  '5. Data retention',
  'We delete your account data within 30 days after closure. We retain billing records for up to 12 months.',
  '',
  '6. Changes to these terms',
  'We will notify you by email at least 14 days before material changes. You can cancel your subscription before the revised terms take effect.',
].join('\n');
