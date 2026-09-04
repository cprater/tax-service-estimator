export type FilingStatus = 'single' | 'hoh' | 'mfs' | 'mfj' | 'widow';

export type PricingType = 'flat' | 'tiered';

export interface FlatFormRule {
  id: string;
  label: string;
  category: string;
  pricingType: 'flat';
  price: number;
}

export interface TieredFormRule {
  id: string;
  label: string;
  category: string;
  pricingType: 'tiered';
  firstPrice: number;
  additionalPrice: number;
}

export type FormRule = FlatFormRule | TieredFormRule;

export interface Category {
  id: string;
  label: string;
}

export interface FlatAddon {
  label: string;
  price: number;
}

export interface UnpricedField {
  id: string;
  label: string;
  note: string;
}

/**
 * Reserved for future conditional/derived pricing logic (e.g. auto-adding
 * one form's price when another form is selected). Empty for now — see
 * PLAN.md open questions re: Form 4797 / Form 8867.
 */
export interface DerivedRule {
  id: string;
  when: { formId: string; minCount?: number };
  addFormId: string;
}

export interface PricingRules {
  version: number;
  baseFees: Record<FilingStatus, number>;
  filingStatusLabels: Record<FilingStatus, string>;
  w2: {
    label: string;
    freeCount: { default: number } & Partial<Record<FilingStatus, number>>;
    additionalPrice: number;
  };
  categories: Category[];
  forms: FormRule[];
  flatAddons: {
    stateReturn: FlatAddon;
    rushFee: FlatAddon;
  };
  unpricedFields: UnpricedField[];
  derivedRules: DerivedRule[];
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
  stateReturn: boolean;
  rushFee: boolean;
}

export interface LineItem {
  id: string;
  label: string;
  quantity: number;
  amount: number;
}

export interface EstimateBreakdown {
  baseFee: LineItem;
  lineItems: LineItem[];
  subtotal: number;
  low: number;
  high: number;
}
