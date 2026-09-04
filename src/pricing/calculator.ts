import rulesData from './rules.json';
import type {
  Condition,
  EstimateBreakdown,
  FilingStatus,
  FormRule,
  LineItem,
  PricingRules,
  QuizAnswers,
} from './types';

export const rules = rulesData as unknown as PricingRules;

export function createInitialAnswers(): QuizAnswers {
  return {
    filingStatus: null,
    dependents: 0,
    w2Count: 0,
    formCounts: {},
    categoryGates: {},
    stateReturn: false,
    rushFee: false,
  };
}

function getW2FreeCount(filingStatus: FilingStatus): number {
  const { freeCount } = rules.w2;
  return freeCount[filingStatus] ?? freeCount.default;
}

function priceForFormRule(rule: FormRule, count: number): number {
  if (count <= 0) return 0;
  if (rule.pricingType === 'flat') {
    return rule.price * count;
  }
  // tiered: first unit priced separately, remainder at additionalPrice each
  return rule.firstPrice + rule.additionalPrice * (count - 1);
}

/**
 * Evaluates the small declarative condition language shared by `visibleWhen`
 * and `derivedRules`. Recursive over `any`/`all`; add new leaf condition
 * types here only — nothing else needs to change.
 */
export function isConditionMet(condition: Condition, answers: QuizAnswers): boolean {
  if ('any' in condition) {
    return condition.any.some((c) => isConditionMet(c, answers));
  }
  if ('all' in condition) {
    return condition.all.every((c) => isConditionMet(c, answers));
  }
  if ('filingStatus' in condition) {
    return answers.filingStatus != null && condition.filingStatus.includes(answers.filingStatus);
  }
  if ('dependents' in condition) {
    return answers.dependents >= condition.dependents.min;
  }
  if ('formId' in condition) {
    const count = answers.formCounts[condition.formId] ?? 0;
    return count >= (condition.minCount ?? 1);
  }
  return false;
}

/** Whether a category's questions should be shown, given its gate question (if any). */
export function isCategoryUnlocked(categoryId: string, answers: QuizAnswers): boolean {
  const category = rules.categories.find((c) => c.id === categoryId);
  if (!category?.gateQuestion) return true;
  return answers.categoryGates[category.gateQuestion.id] === true;
}

/**
 * Whether a specific form/question should be shown: its category must be
 * unlocked (no gate, or gate answered "yes"), and its own `visibleWhen`
 * condition (if any) must be met.
 */
export function isFormVisible(rule: FormRule, answers: QuizAnswers): boolean {
  if (!isCategoryUnlocked(rule.category, answers)) return false;
  if (!rule.visibleWhen) return true;
  return isConditionMet(rule.visibleWhen, answers);
}

/**
 * Pure calculation function driven entirely by the JSON rules file.
 * Adding/adjusting a price only requires editing rules.json — this
 * function does not need to change for new flat/tiered form rules.
 */
export function calculateEstimate(answers: QuizAnswers): EstimateBreakdown {
  const filingStatus = answers.filingStatus ?? 'single';
  const baseFeeAmount = rules.baseFees[filingStatus];

  const baseFee: LineItem = {
    id: 'baseFee',
    label: `Base Fee (${rules.filingStatusLabels[filingStatus]})`,
    quantity: 1,
    amount: baseFeeAmount,
  };

  const lineItems: LineItem[] = [];

  // W-2s: tiered free allotment by filing status, then flat additional price
  const freeW2Count = getW2FreeCount(filingStatus);
  const billableW2Count = Math.max(0, answers.w2Count - freeW2Count);
  if (billableW2Count > 0) {
    lineItems.push({
      id: 'w2',
      label: rules.w2.label,
      quantity: billableW2Count,
      amount: billableW2Count * rules.w2.additionalPrice,
    });
  }

  // Per-form rules (flat or tiered), driven generically by rules.json.
  // A hidden form (category not unlocked, or its own visibleWhen not met)
  // is never priced, even if a stale count exists from a prior answer —
  // this keeps pricing and UI visibility always in sync.
  for (const rule of rules.forms) {
    if (!isFormVisible(rule, answers)) continue;
    const count = answers.formCounts[rule.id] ?? 0;
    const amount = priceForFormRule(rule, count);
    if (amount > 0) {
      lineItems.push({ id: rule.id, label: rule.label, quantity: count, amount });
    }
  }

  // Flat add-ons
  if (answers.stateReturn) {
    lineItems.push({
      id: 'stateReturn',
      label: rules.flatAddons.stateReturn.label,
      quantity: 1,
      amount: rules.flatAddons.stateReturn.price,
    });
  }
  if (answers.rushFee) {
    lineItems.push({
      id: 'rushFee',
      label: rules.flatAddons.rushFee.label,
      quantity: 1,
      amount: rules.flatAddons.rushFee.price,
    });
  }

  // Derived rules: auto-add a form's price when a condition is met (e.g.
  // Form 8867 Due Diligence required alongside certain credits), but only
  // if the client hasn't already manually selected that form themselves —
  // avoids double-charging.
  for (const derived of rules.derivedRules) {
    const alreadyManuallySelected = (answers.formCounts[derived.addFormId] ?? 0) > 0;
    if (alreadyManuallySelected) continue;
    if (!isConditionMet(derived.when, answers)) continue;
    const addRule = rules.forms.find((f) => f.id === derived.addFormId);
    if (addRule) {
      const amount = priceForFormRule(addRule, 1);
      lineItems.push({
        id: derived.addFormId,
        label: `${addRule.label} (auto-added)`,
        quantity: 1,
        amount,
        autoAdded: true,
      });
    }
  }

  const subtotal = baseFeeAmount + lineItems.reduce((sum, item) => sum + item.amount, 0);
  const low = Math.round(subtotal * rules.estimateRange.lowMultiplier);
  const high = Math.round(subtotal * rules.estimateRange.highMultiplier);

  return { baseFee, lineItems, subtotal, low, high };
}
