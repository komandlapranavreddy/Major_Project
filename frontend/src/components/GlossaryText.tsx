import { useId, useState } from 'react';

const definitions: Record<string, string> = {
  agreement: 'A set of terms accepted by the parties.',
  arbitration: 'A process where an arbitrator decides a dispute outside the ordinary court process.',
  assignee: 'A person or organization that receives rights transferred from someone else.',
  assignment: 'A transfer of a right or obligation to someone else.',
  'auto-renewal': 'A term that renews automatically unless a party takes the steps required to stop it.',
  breach: 'A failure to do something the agreement requires.',
  carveout: 'An exception to a general rule or obligation.',
  consideration: 'Something of value exchanged under an agreement.',
  'confidential information': 'Information the agreement identifies as subject to confidentiality obligations.',
  counterparty: 'The other person or organization involved in an agreement.',
  cure: 'An opportunity to correct a breach within the time allowed.',
  deliverables: 'The work or items a party is expected to provide.',
  disclosure: 'Sharing or making information available.',
  'effective date': 'The date when an agreement or provision starts to apply.',
  enforceability: 'Whether a provision can be given legal effect.',
  exhibit: 'An attachment that provides details or additional terms.',
  'force majeure': 'An event outside a party’s control that may excuse or delay performance under the contract.',
  'governing law': 'The laws the contract says should be used to interpret it.',
  indemnity: 'An agreement to cover certain losses or claims described in the contract.',
  infringement: 'An unauthorized use of someone else’s protected right.',
  'intellectual property': 'Rights connected to inventions, creative works, brands, or other protected material.',
  jurisdiction: 'The authority of a court or other body to hear a dispute.',
  liability: 'Responsibility for a loss, obligation, or claim.',
  'liability cap': 'A stated limit on the amount a party may owe for specified claims.',
  license: 'Permission to use specified rights, subject to the stated conditions.',
  'material breach': 'A serious breach that affects an important part of the agreement.',
  mediation: 'A process where a neutral person helps the parties try to reach an agreement.',
  'non-disclosure': 'A commitment to keep specified information from being shared.',
  'non-solicitation': 'A restriction on approaching certain employees, customers, or other people.',
  'notice period': 'The time that must pass after notice is given before a stated action takes effect.',
  obligation: 'Something a party is required to do or avoid doing.',
  'personal data': 'Information that relates to an identifiable person.',
  'pro rata': 'In proportion to a stated amount, share, or time period.',
  remedies: 'Ways to address a violation, such as payment or a court order.',
  retention: 'Keeping information or records for a period of time.',
  'reverse engineering': 'Examining how something is made or works to understand its design.',
  schedule: 'An attachment containing details referred to in another part of the agreement.',
  severability: 'A provision addressing what happens to the rest of an agreement if one part cannot apply.',
  subcontractor: 'Someone engaged by a contractor to perform part of the work.',
  survival: 'A provision that continues to apply after the agreement ends.',
  termination: 'The ending of an agreement or obligation.',
  'third party': 'A person or organization outside the agreement.',
  waiver: 'Giving up or choosing not to enforce a particular right.',
  warranty: 'A promise or assurance about a product, service, fact, or condition.',
};

const terms = Object.keys(definitions).sort((a, b) => b.length - a.length);
const divider = new RegExp('\\b(' + terms.join('|') + ')\\b', 'gi');

function Term({ text, definition }: { text: string; definition: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        className="inline rounded-sm underline decoration-dotted underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        aria-describedby={id}
        aria-expanded={open}
        onClick={() => setOpen(true)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); }}
      >
        {text}
      </button>
      <span
        id={id}
        role="tooltip"
        className={`relative z-10 mt-1 w-full rounded-lg border border-border bg-card px-3 py-2 text-left text-xs font-normal leading-relaxed text-foreground shadow-md ${open ? 'inline-block' : 'hidden'}`}
      >
        {definition}
      </span>
    </span>
  );
}

export function GlossaryText({ text }: { text: string }) {
  // Decorate the first occurrence of each term to keep long quotes readable.
  const seen = new Set<string>();
  return text.split(divider).map((part, index) => {
    const key = part.toLowerCase();
    if (index % 2 === 0 || seen.has(key)) return part;
    seen.add(key);
    return <Term key={index} text={part} definition={definitions[key]} />;
  });
}
