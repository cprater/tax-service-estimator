import rulesData from './rules.json';
import type {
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

  // Per-form rules (flat or tiered), driven generically by rules.json
  for (const rule of rules.forms) {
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

  // Derived rules reserved for future conditional logic (currently empty)
  for (const derived of rules.derivedRules) {
    const triggerCount = answers.formCounts[derived.when.formId] ?? 0;
    const threshold = derived.when.minCount ?? 1;
    if (triggerCount >= threshold) {
      const addRule = rules.forms.find((f) => f.id === derived.addFormId);
      if (addRule) {
        const amount = priceForFormRule(addRule, 1);
        lineItems.push({ id: derived.addFormId, label: addRule.label, quantity: 1, amount });
      }
    }
  }

  const subtotal = baseFeeAmount + lineItems.reduce((sum, item) => sum + item.amount, 0);
  const low = Math.round(subtotal * rules.estimateRange.lowMultiplier);
  const high = Math.round(subtotal * rules.estimateRange.highMultiplier);

  return { baseFee, lineItems, subtotal, low, high };
}
