export type FilingStatus = 'single' | 'hoh' | 'mfs' | 'mfj' | 'widow';

export type PricingType = 'flat' | 'tiered';

/**
 * Small declarative condition language used for both `visibleWhen` (should a
 * question be shown at all) and `derivedRules` (should a form be
 * auto-added). Kept intentionally minimal — leaf conditions reference an
 * existing form's count, the filing status, or the dependents count; `any`/
 * `all` combine leaf conditions. New condition types should be added here
 * and in `isConditionMet` only — no other code needs to change.
 */
export interface FormCountCondition {
  formId: string;
  minCount?: number;
}

export interface FilingStatusCondition {
  filingStatus: FilingStatus[];
}

export interface DependentsCondition {
  dependents: { min: number };
}

export type LeafCondition = FormCountCondition | FilingStatusCondition | DependentsCondition;

export interface AnyCondition {
  any: Condition[];
}

export interface AllCondition {
  all: Condition[];
}

export type Condition = LeafCondition | AnyCondition | AllCondition;

export interface FlatFormRule {
  id: string;
  label: string;
  category: string;
  pricingType: 'flat';
  price: number;
  /** If present, this question is hidden until the condition is met. */
  visibleWhen?: Condition;
  /** If present, caps the quantity the client can enter for this item (e.g. "max 4 per account"). */
  maxCount?: number;
}

export interface TieredFormRule {
  id: string;
  label: string;
  category: string;
  pricingType: 'tiered';
  firstPrice: number;
  additionalPrice: number;
  /** If present, this question is hidden until the condition is met. */
  visibleWhen?: Condition;
  /** If present, caps the quantity the client can enter for this item (e.g. "max 4 per account"). */
  maxCount?: number;
}

export type FormRule = FlatFormRule | TieredFormRule;

/**
 * A single item counted toward a shared free allotment (see
 * `SharedFreeAllotment`). `kind: 'w2'` refers to the special `w2Count`
 * field; anything else references a normal flat-priced form by id.
 */
export type SharedFreeAllotmentMember = { kind: 'w2' } | { formId: string };

/**
 * A pool of "free" units shared across several item types (e.g. W-2s,
 * 1099-Rs, Social Security), instead of each type having its own separate
 * free allotment. The highest-value units across all member types are made
 * free first, so the client benefits the most from the free slots
 * regardless of which document types they actually have.
 */
export interface SharedFreeAllotment {
  id: string;
  label: string;
  freeCount: { default: number } & Partial<Record<FilingStatus, number>>;
  members: SharedFreeAllotmentMember[];
}

export interface GateQuestion {
  id: string;
  label: string;
}

export interface Category {
  id: string;
  label: string;
  /**
   * If present, the entire category is hidden behind a single yes/no
   * question (e.g. "Do you have self-employment, rental, or farm income?").
   * All forms in this category stay hidden until the client answers "yes".
   */
  gateQuestion?: GateQuestion;
}

export interface FlatAddon {
  label: string;
  price: number;
}

/** A fee calculated as a percentage of the subtotal (e.g. credit card processing). */
export interface PercentAddon {
  label: string;
  /** Whole-number percent, e.g. 3 for 3%. */
  percent: number;
}

export interface UnpricedField {
  id: string;
  label: string;
  note: string;
}

/**
 * Reserved for conditional/derived pricing logic — auto-adding one form's
 * price when other answers meet a condition (e.g. Form 8867 Due Diligence
 * auto-added when the Education Credit or Dependent Care Credit is claimed,
 * or the filing status is Head of Household). See PLAN.md.
 */
export interface DerivedRule {
  id: string;
  when: Condition;
  addFormId: string;
}

export interface PricingRules {
  version: number;
  baseFees: Record<FilingStatus, number>;
  filingStatusLabels: Record<FilingStatus, string>;
  w2: {
    label: string;
    additionalPrice: number;
  };
  categories: Category[];
  forms: FormRule[];
  flatAddons: {
    stateReturn: FlatAddon;
    rushFee: FlatAddon;
  };
  percentAddons: {
    creditCardFee: PercentAddon;
  };
  unpricedFields: UnpricedField[];
  derivedRules: DerivedRule[];
  /** Pools of free units shared across several item types. See `SharedFreeAllotment`. */
  sharedFreeAllotments: SharedFreeAllotment[];
  estimateRange: {
    lowMultiplier: number;
    highMultiplier: number;
    note: string;
  };
}

/** User's answers collected throughout the quiz. */
export interface QuizAnswers {
  filingStatus: FilingStatus | null;
  dependents: number;
  w2Count: number;
  formCounts: Record<string, number>;
  /** Answers to each category's gate question, keyed by GateQuestion.id. */
  categoryGates: Record<string, boolean>;
  stateReturn: boolean;
  rushFee: boolean;
  creditCardFee: boolean;
}

export interface LineItem {
  id: string;
  label: string;
  quantity: number;
  amount: number;
  /** True when this line item was added automatically via a derived rule. */
  autoAdded?: boolean;
}

export interface EstimateBreakdown {
  baseFee: LineItem;
  lineItems: LineItem[];
  subtotal: number;
  low: number;
  high: number;
}
