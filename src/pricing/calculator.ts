import rulesData from './rules.json';
import type {
  Condition,
  EstimateBreakdown,
  FilingStatus,
  FormRule,
  LineItem,
  PricingRules,
  QuizAnswers,
  SharedFreeAllotmentMember,
} from './types';

export const rules = rulesData as unknown as PricingRules;

/**
 * Filing statuses that require at least one dependent to be eligible
 * (Head of Household and Qualifying Surviving Spouse both have an IRS
 * dependent requirement). Mirrors the same "must have a dependent" gating
 * already used for Form 2441's visibleWhen.
 */
export const FILING_STATUSES_REQUIRING_DEPENDENT: FilingStatus[] = ['hoh', 'widow'];

export function filingStatusRequiresDependent(status: FilingStatus): boolean {
  return FILING_STATUSES_REQUIRING_DEPENDENT.includes(status);
}

export function isFilingStatusAvailable(status: FilingStatus, dependents: number): boolean {
  return !filingStatusRequiresDependent(status) || dependents >= 1;
}

/**
 * Validates the filing-status step as a whole before the user can advance.
 * Head of Household / Qualifying Surviving Spouse are always selectable in
 * the dropdown, but require at least one dependent to proceed -- an
 * unselected filing status (defaults to "single" for pricing) does not
 * block advancing.
 */
export function isFilingStatusStepValid(answers: Pick<QuizAnswers, 'filingStatus' | 'dependents'>): boolean {
  if (!answers.filingStatus) return true;
  return isFilingStatusAvailable(answers.filingStatus, answers.dependents);
}

export function createInitialAnswers(): QuizAnswers {
  return {
    filingStatus: null,
    dependents: 0,
    w2Count: 0,
    formCounts: {},
    categoryGates: {},
    stateReturn: false,
    rushFee: false,
    creditCardFee: false,
  };
}

function priceForFormRule(rule: FormRule, count: number): number {
  if (count <= 0) return 0;
  const cappedCount = rule.maxCount != null ? Math.min(count, rule.maxCount) : count;
  if (rule.pricingType === 'flat') {
    return rule.price * cappedCount;
  }
  // tiered: first unit priced separately, remainder at additionalPrice each
  return rule.firstPrice + rule.additionalPrice * (cappedCount - 1);
}

/** Stable key identifying a shared-free-allotment member across the app. */
function memberKey(member: SharedFreeAllotmentMember): string {
  return 'kind' in member ? member.kind : member.formId;
}

/** How many of this member type the client has entered (w2Count or a formCounts lookup). */
function memberCount(member: SharedFreeAllotmentMember, answers: QuizAnswers): number {
  if ('kind' in member) return answers.w2Count;
  return answers.formCounts[member.formId] ?? 0;
}

/**
 * The per-unit price used to rank members for "most valuable first" free
 * allotment — derived from existing pricing definitions (w2's additional
 * price, or a form's flat/tiered-additional price) so there's a single
 * source of truth and no risk of the two drifting apart.
 */
function memberUnitPrice(member: SharedFreeAllotmentMember): number {
  if ('kind' in member) return rules.w2.additionalPrice;
  const rule = rules.forms.find((f) => f.id === member.formId);
  if (!rule) return 0;
  return rule.pricingType === 'flat' ? rule.price : rule.additionalPrice;
}

/**
 * Computes, for each shared free allotment in rules.json, how many free
 * units apply to each member (keyed by `memberKey`). All of a client's
 * items across the pool's members are pooled together and sorted by unit
 * value descending, so the highest-value items (e.g. a $10 W-2 over a $5
 * 1099-R) are the ones made free — maximizing the client's benefit rather
 * than free-ing an arbitrary/first-encountered item.
 */
function computeSharedFreeUnits(answers: QuizAnswers): Record<string, number> {
  const filingStatus = answers.filingStatus ?? 'single';
  const freeUnitsByKey: Record<string, number> = {};

  for (const allotment of rules.sharedFreeAllotments) {
    const freeCount = allotment.freeCount[filingStatus] ?? allotment.freeCount.default;
    if (freeCount <= 0) continue;

    const units: { key: string; value: number }[] = [];
    for (const member of allotment.members) {
      const key = memberKey(member);
      const count = memberCount(member, answers);
      const value = memberUnitPrice(member);
      for (let i = 0; i < count; i++) {
        units.push({ key, value });
      }
    }
    units.sort((a, b) => b.value - a.value);

    for (const unit of units.slice(0, freeCount)) {
      freeUnitsByKey[unit.key] = (freeUnitsByKey[unit.key] ?? 0) + 1;
    }
  }

  return freeUnitsByKey;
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

  // Shared free allotments (e.g. up to 2 free items across W-2s, 1099-Rs,
  // and Social Security for MFJ/Qualifying Surviving Spouse): the highest-value units across
  // all pool members are made free first, so the client gets the maximum
  // benefit from their free slots regardless of which document types they
  // actually have.
  const freeUnits = computeSharedFreeUnits(answers);

  // W-2s: billable count = total minus free units assigned to w2 above
  const billableW2Count = Math.max(0, answers.w2Count - (freeUnits.w2 ?? 0));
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
    const rawCount = answers.formCounts[rule.id] ?? 0;
    const billableCount = Math.max(0, rawCount - (freeUnits[rule.id] ?? 0));
    const amount = priceForFormRule(rule, billableCount);
    if (amount > 0) {
      lineItems.push({ id: rule.id, label: rule.label, quantity: billableCount, amount });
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
  // avoids double-charging. Also tracks which forms have already been
  // auto-added so far in this loop, so if multiple derivedRules entries
  // ever target the same addFormId (e.g. several independent due-diligence
  // triggers), the client is still only charged once for it.
  const autoAddedFormIds = new Set<string>();
  for (const derived of rules.derivedRules) {
    const alreadyManuallySelected = (answers.formCounts[derived.addFormId] ?? 0) > 0;
    if (alreadyManuallySelected || autoAddedFormIds.has(derived.addFormId)) continue;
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
      autoAddedFormIds.add(derived.addFormId);
    }
  }

  // Credit card processing fee: a flat percentage of everything else the
  // client owes (base fee + all other line items/add-ons), added last so it
  // isn't charged on top of itself.
  if (answers.creditCardFee) {
    const preFeeSubtotal = baseFeeAmount + lineItems.reduce((sum, item) => sum + item.amount, 0);
    const { label, percent } = rules.percentAddons.creditCardFee;
    const amount = Math.round(preFeeSubtotal * (percent / 100) * 100) / 100;
    lineItems.push({
      id: 'creditCardFee',
      label: `${label} (${percent}%)`,
      quantity: 1,
      amount,
    });
  }

  const subtotal = baseFeeAmount + lineItems.reduce((sum, item) => sum + item.amount, 0);
  const low = Math.round(subtotal * rules.estimateRange.lowMultiplier);
  const high = Math.round(subtotal * rules.estimateRange.highMultiplier);

  return { baseFee, lineItems, subtotal, low, high };
}
