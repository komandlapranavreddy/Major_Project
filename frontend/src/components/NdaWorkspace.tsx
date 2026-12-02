import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ListChecks, Plus, Trash2 } from 'lucide-react';
import { ReviewWorkspace, type ReviewFinding, type ReviewWorkspaceProps } from '@/components/ReviewWorkspace';
import { Button } from '@/components/ui/button';
import { runNdaFinding } from '@/lib/ndaReview';

interface SavedRule {
  id: string;
  statement: string;
}

interface RulesDocument {
  docId: string;
  incomplete: boolean;
}

const storageKey = 'edgelegal.nda-rules.v1';
const maxRules = 10;
const maxRuleLength = 500;
const suggestions = [
  'The receiving party may share confidential information with advisers bound by confidentiality.',
  'Confidentiality obligations continue after the agreement ends.',
  'The receiving party must return or destroy confidential information when the agreement ends.',
];

function readRules(): SavedRule[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    if (!Array.isArray(saved)) return [];
    return saved.filter((item): item is SavedRule => (
      item && typeof item.id === 'string' && typeof item.statement === 'string'
      && item.statement.trim().length > 0 && item.statement.length <= maxRuleLength
    )).slice(0, maxRules);
  } catch {
    return [];
  }
}

interface NdaWorkspaceProps extends ReviewWorkspaceProps {
  rulesDocument?: RulesDocument;
  onDocumentDeleted?: () => void;
}

export function NdaWorkspace({ rulesDocument, onDocumentDeleted, ...props }: NdaWorkspaceProps) {
  const [showRules, setShowRules] = useState(false);
  const [rules, setRules] = useState(readRules);
  const [draft, setDraft] = useState('');
  const [message, setMessage] = useState('');
  const [ruleFindings, setRuleFindings] = useState<ReviewFinding[]>([]);
  const [ruleQuestions, setRuleQuestions] = useState<Record<string, string>>({});
  const [running, setRunning] = useState(false);
  const pending = useRef<AbortController | null>(null);

  useEffect(() => () => pending.current?.abort(), []);

  function updateRules(next: SavedRule[]) {
    setRules(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setMessage('');
    } catch {
      setMessage('Browser storage is unavailable. These rules will last until you leave this page.');
    }
  }

  function addRule(value: string) {
    const statement = value.trim();
    if (running || !statement || statement.length > maxRuleLength || rules.length >= maxRules) return;
    if (rules.some((rule) => rule.statement.toLocaleLowerCase() === statement.toLocaleLowerCase())) {
      setMessage('You already added this rule.');
      return;
    }
    updateRules([...rules, { id: crypto.randomUUID(), statement }]);
    setDraft('');
  }

  function submitRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    addRule(draft);
  }

  function removeRule(id: string) {
    updateRules(rules.filter((rule) => rule.id !== id));
    setRuleFindings((current) => current.filter((finding) => finding.id !== id));
    setRuleQuestions((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  async function runRules(retryId?: string) {
    if (!rulesDocument || pending.current) return;
    const checks = retryId ? rules.filter(({ id }) => id === retryId) : rules;
    if (!checks.length) return;
    const controller = new AbortController();
    pending.current = controller;
    setRunning(true);
    if (!retryId) setRuleFindings([]);

    try {
      for (const rule of checks) {
        if (controller.signal.aborted) break;
        const finding = await runNdaFinding(
          rulesDocument.docId, { ...rule, label: rule.statement }, rulesDocument.incomplete,
          controller.signal, 'custom',
        );
        if (!controller.signal.aborted) {
          setRuleFindings((current) => retryId
            ? current.map((existing) => existing.id === retryId ? finding : existing)
            : [...current, finding]);
        }
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setMessage(error instanceof Error ? error.message : 'Could not finish the rule checks.');
      }
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setRunning(false);
    }
  }

  const viewingRules = Boolean(showRules && rulesDocument && !props.alternateView);
  if (!viewingRules) {
    return (
      <ReviewWorkspace
        key="checklist"
        {...props}
        documentId={rulesDocument?.docId}
        documentTools={rulesDocument && onDocumentDeleted ? { docId: rulesDocument.docId, onDeleted: onDocumentDeleted } : undefined}
        actions={
          <>
            {rulesDocument && !props.alternateView && (
              <Button type="button" variant="outline" size="sm" disabled={props.busy} onClick={() => setShowRules(true)}>
                <ListChecks aria-hidden="true" className="h-4 w-4" />
                My rules
              </Button>
            )}
            {props.actions}
          </>
        }
      />
    );
  }

  return (
    <ReviewWorkspace
      key="custom-rules"
      title="My rules"
      eyebrow="Local NDA review"
      description="Check the PDF against requirements you write yourself."
      file={props.file}
      documentId={rulesDocument?.docId}
      findings={ruleFindings}
      exportDetails={props.exportDetails ? {
        ...props.exportDetails,
        checklistName: 'Custom NDA rules',
        note: 'Results for custom wording may be incomplete. Verify the source and any exceptions.',
      } : undefined}
      questionDrafts={{ value: ruleQuestions, onChange: setRuleQuestions }}
      busy={running}
      onRetry={(id) => void runRules(id)}
      emptyFindingsMessage={running ? 'Findings will appear as each rule finishes.' : 'Run your rules to see the findings here.'}
      actions={
        <Button type="button" variant="outline" size="sm" disabled={running} onClick={() => setShowRules(false)}>
          Back to checklist
        </Button>
      }
    >
      <section aria-labelledby="rules-editor" className="mb-6 max-w-4xl space-y-4 rounded-2xl border border-border/70 bg-card p-5">
        <div>
          <h2 id="rules-editor" className="font-semibold">Requirements to check</h2>
          <p id="rules-help" className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Write one statement per rule. Rules are saved in this browser. Checks may send the rule and related excerpts to Groq.
          </p>
        </div>
        <form onSubmit={submitRule} className="flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1 space-y-1.5 text-sm font-medium">
            <span>New rule</span>
            <input
              value={draft}
              maxLength={maxRuleLength}
              aria-describedby="rules-help"
              placeholder="The agreement allows sharing with legal advisers."
              disabled={running || rules.length >= maxRules}
              onChange={(event) => setDraft(event.target.value)}
              className="block min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <Button type="submit" disabled={running || !draft.trim() || rules.length >= maxRules}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Add rule
          </Button>
        </form>
        {rules.length > 0 && (
          <ul aria-label="Your rules" className="space-y-2">
            {rules.map(({ id, statement }) => (
              <li key={id} className="flex items-start justify-between gap-2 rounded-xl bg-muted/45 p-2.5">
                <p className="min-w-0 break-words px-1 py-1 text-sm leading-relaxed">{statement}</p>
                <Button type="button" variant="ghost" size="sm" disabled={running} onClick={() => removeRule(id)}>
                  <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Suggested rules</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((statement) => (
              <button
                type="button"
                key={statement}
                className="rounded-lg border border-border px-2.5 py-1.5 text-left text-xs text-muted-foreground hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                disabled={running || rules.length >= maxRules || rules.some((rule) => rule.statement === statement)}
                onClick={() => addRule(statement)}
              >
                {statement}
              </button>
            ))}
          </div>
        </div>
        {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
          <Button type="button" onClick={() => void runRules()} disabled={running || !rules.length}>
            {running ? 'Checking rules…' : 'Check my rules'}
          </Button>
          <p role="status" className="text-xs text-muted-foreground">
            {rules.length} of {maxRules} rules · {ruleFindings.length} checked
          </p>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Custom wording can be harder to check. Read the source passages and any exceptions before relying on a finding.
        </p>
      </section>
    </ReviewWorkspace>
  );
}
