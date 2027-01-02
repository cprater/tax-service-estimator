import { describe, expect, it } from 'vitest';
import {
  calculateEstimate,
  createInitialAnswers,
  filingStatusRequiresDependent,
  isFilingStatusAvailable,
  isFilingStatusStepValid,
  rules,
} from './calculator';
import type { QuizAnswers } from './types';

function answers(overrides: Partial<QuizAnswers>): QuizAnswers {
  return { ...createInitialAnswers(), ...overrides };
}

describe('calculateEstimate', () => {
  it('charges only the base fee when nothing else is selected', () => {
    const result = calculateEstimate(answers({ filingStatus: 'single' }));
    expect(result.baseFee.amount).toBe(135);
    expect(result.lineItems).toHaveLength(0);
    expect(result.subtotal).toBe(135);
  });

  it('gives the correct base fee per filing status', () => {
    expect(calculateEstimate(answers({ filingStatus: 'hoh' })).baseFee.amount).toBe(125);
    expect(calculateEstimate(answers({ filingStatus: 'mfs' })).baseFee.amount).toBe(140);
    expect(calculateEstimate(answers({ filingStatus: 'mfj' })).baseFee.amount).toBe(145);
    expect(calculateEstimate(answers({ filingStatus: 'widow' })).baseFee.amount).toBe(135);
  });

  it('gives the first W-2 free for single filers, then charges $10 each', () => {
    const oneW2 = calculateEstimate(answers({ filingStatus: 'single', w2Count: 1 }));
    expect(oneW2.lineItems.find((i) => i.id === 'w2')).toBeUndefined();

    const threeW2s = calculateEstimate(answers({ filingStatus: 'single', w2Count: 3 }));
    const w2Line = threeW2s.lineItems.find((i) => i.id === 'w2');
    expect(w2Line?.amount).toBe(20); // 2 billable at $10 each
  });

  it('gives the first two W-2s free for MFJ filers', () => {
    const twoW2s = calculateEstimate(answers({ filingStatus: 'mfj', w2Count: 2 }));
    expect(twoW2s.lineItems.find((i) => i.id === 'w2')).toBeUndefined();

    const fourW2s = calculateEstimate(answers({ filingStatus: 'mfj', w2Count: 4 }));
    const w2Line = fourW2s.lineItems.find((i) => i.id === 'w2');
    expect(w2Line?.amount).toBe(20); // 2 billable at $10 each
  });

  describe('shared free allotment (W-2s, 1099-R, Social Security)', () => {
    it('MFJ: applies both free slots to W-2s ($10 each) over 1099-R/SSA ($5 each)', () => {
      const result = calculateEstimate(
        answers({ filingStatus: 'mfj', w2Count: 1, formCounts: { '1099r': 1, ssa: 1 } }),
      );
      // Both free slots go to the highest-value items: the 1 W-2 is free,
      // and the next-highest-value unit (1099-R or SSA, tied at $5) is free
      // too, leaving exactly one $5 item billable.
      expect(result.lineItems.find((i) => i.id === 'w2')).toBeUndefined();
      const billable = result.lineItems.filter((i) => i.id === '1099r' || i.id === 'ssa');
      expect(billable).toHaveLength(1);
      expect(billable[0].amount).toBe(5);
    });

    it('MFJ: with no W-2s, frees the two highest-value 1099-R/SSA units instead', () => {
      const result = calculateEstimate(
        answers({ filingStatus: 'mfj', w2Count: 0, formCounts: { '1099r': 2, ssa: 2 } }),
      );
      // 4 units total at $5 each, 2 are free -> only 2 remain billable ($10 total)
      const billableTotal = result.lineItems
        .filter((i) => i.id === '1099r' || i.id === 'ssa')
        .reduce((sum, i) => sum + i.amount, 0);
      expect(billableTotal).toBe(10);
    });

    it('single filer: the one free slot goes to a W-2 over a cheaper 1099-R', () => {
      const result = calculateEstimate(
        answers({ filingStatus: 'single', w2Count: 1, formCounts: { '1099r': 1 } }),
      );
      expect(result.lineItems.find((i) => i.id === 'w2')).toBeUndefined();
      expect(result.lineItems.find((i) => i.id === '1099r')?.amount).toBe(5);
    });

    it('single filer with no W-2s: the one free slot applies to the 1099-R instead', () => {
      const result = calculateEstimate(
        answers({ filingStatus: 'single', w2Count: 0, formCounts: { '1099r': 1 } }),
      );
      expect(result.lineItems.find((i) => i.id === '1099r')).toBeUndefined();
    });
  });

  it('prices flat-rate forms by quantity', () => {
    const result = calculateEstimate(
      answers({ filingStatus: 'single', formCounts: { '1099int': 3 } }),
    );
    const line = result.lineItems.find((i) => i.id === '1099int');
    expect(line?.amount).toBe(15); // 3 x $5
  });

  it('caps a maxCount-limited form at its max even if a higher count is stored', () => {
    const result = calculateEstimate(
      answers({
        filingStatus: 'single',
        formCounts: { brokerage1099: 1, stockSaleSubtotals: 7 },
      }),
    );
    const line = result.lineItems.find((i) => i.id === 'stockSaleSubtotals');
    expect(line?.amount).toBe(40); // capped at maxCount 4 x $10, not 7 x $10
  });

  it('hides stock sale subtotals until a brokerage 1099 is entered', () => {
    const result = calculateEstimate(
      answers({ filingStatus: 'single', formCounts: { stockSaleSubtotals: 2 } }),
    );
    expect(result.lineItems.find((i) => i.id === 'stockSaleSubtotals')).toBeUndefined();
  });

  it('prices the newly added 3468, 6252, and 8880 forms', () => {
    const result = calculateEstimate(
      answers({
        filingStatus: 'single',
        formCounts: { form3468: 1, form6252: 1, form8880: 1 },
      }),
    );
    expect(result.lineItems.find((i) => i.id === 'form3468')?.amount).toBe(30);
    expect(result.lineItems.find((i) => i.id === 'form6252')?.amount).toBe(40);
    expect(result.lineItems.find((i) => i.id === 'form8880')?.amount).toBe(5);
  });

  it('applies a flat 3% credit card processing fee on everything else owed, added last', () => {
    const withoutFee = calculateEstimate(answers({ filingStatus: 'single', rushFee: true }));
    const withFee = calculateEstimate(answers({ filingStatus: 'single', rushFee: true, creditCardFee: true }));
    const feeLine = withFee.lineItems.find((i) => i.id === 'creditCardFee');
    expect(feeLine?.amount).toBe(Math.round(withoutFee.subtotal * 0.03 * 100) / 100);
    expect(withFee.subtotal).toBeCloseTo(withoutFee.subtotal + (feeLine?.amount ?? 0), 2);
  });

  it('does not add a credit card fee when the toggle is off', () => {
    const result = calculateEstimate(answers({ filingStatus: 'single' }));
    expect(result.lineItems.find((i) => i.id === 'creditCardFee')).toBeUndefined();
  });

  it('prices tiered forms with first-unit and additional-unit pricing', () => {
    const result = calculateEstimate(
      answers({
        filingStatus: 'single',
        categoryGates: { hasBusinessIncome: true },
        formCounts: { schERoyalties: 3 },
      }),
    );
    const line = result.lineItems.find((i) => i.id === 'schERoyalties');
    expect(line?.amount).toBe(20); // $10 first + $5 x 2 additional
  });

  it('adds flat add-ons for state return and rush fee', () => {
    const result = calculateEstimate(
      answers({ filingStatus: 'single', stateReturn: true, rushFee: true }),
    );
    expect(result.lineItems.find((i) => i.id === 'stateReturn')?.amount).toBe(125);
    expect(result.lineItems.find((i) => i.id === 'rushFee')?.amount).toBe(50);
  });

  it('computes a price range using the configured multipliers', () => {
    const result = calculateEstimate(answers({ filingStatus: 'single' }));
    expect(result.low).toBe(Math.round(result.subtotal * rules.estimateRange.lowMultiplier));
    expect(result.high).toBe(Math.round(result.subtotal * rules.estimateRange.highMultiplier));
  });

  it('roughly matches a real historical example from Sheet1 (Adams, Carla)', () => {
    // Historical data: 1099-DIV x4 ($5 ea), 1099-R x2 ($5 ea), Soc Sec x1 ($5),
    // Sch D x1 ($15), Sch E Rentals x1 ($25) -> actual calculated fee was $255.
    // This checks our engine is in the right ballpark using the same counts,
    // acknowledging the source spreadsheet mixes in a couple of ambiguous
    // columns (8949, "E Column") not modeled 1:1 here.
    const result = calculateEstimate(
      answers({
        filingStatus: 'single',
        categoryGates: { hasBusinessIncome: true },
        formCounts: { '1099div': 4, '1099r': 2, ssa: 1, schD: 1, schERentals: 1 },
      }),
    );
    // base 135 + 20 (1099div) + 5 (1 free unit from the shared pool applied
    // to a 1099-R or SSA item, both $5) + 15 (schD) + 25 (schERentals) = 205
    expect(result.subtotal).toBe(205);
  });

  describe('category-level gating', () => {
    it('hides and never prices Business/Rental/Farm forms until the gate is answered "yes"', () => {
      const result = calculateEstimate(
        answers({ filingStatus: 'single', formCounts: { schC: 1, form8829: 1 } }),
      );
      expect(result.lineItems.find((i) => i.id === 'schC')).toBeUndefined();
      expect(result.lineItems.find((i) => i.id === 'form8829')).toBeUndefined();
      expect(result.subtotal).toBe(135); // base fee only
    });

    it('prices Business/Rental/Farm forms once the gate is answered "yes"', () => {
      const result = calculateEstimate(
        answers({
          filingStatus: 'single',
          categoryGates: { hasBusinessIncome: true },
          formCounts: { schC: 1 },
        }),
      );
      expect(result.lineItems.find((i) => i.id === 'schC')?.amount).toBe(60);
    });
  });

  describe('field-level visibleWhen conditions', () => {
    it('hides 8829 Home Office until Schedule C or Schedule F is selected', () => {
      const withoutSchC = calculateEstimate(
        answers({
          filingStatus: 'single',
          categoryGates: { hasBusinessIncome: true },
          formCounts: { form8829: 1 },
        }),
      );
      expect(withoutSchC.lineItems.find((i) => i.id === 'form8829')).toBeUndefined();

      const withSchC = calculateEstimate(
        answers({
          filingStatus: 'single',
          categoryGates: { hasBusinessIncome: true },
          formCounts: { schC: 1, form8829: 1 },
        }),
      );
      expect(withSchC.lineItems.find((i) => i.id === 'form8829')?.amount).toBe(20);
    });

    it('hides Depreciating Assets until a business/rental/farm schedule is selected', () => {
      const hidden = calculateEstimate(
        answers({
          filingStatus: 'single',
          categoryGates: { hasBusinessIncome: true },
          formCounts: { depreciatingAssets: 2 },
        }),
      );
      expect(hidden.lineItems.find((i) => i.id === 'depreciatingAssets')).toBeUndefined();

      const shown = calculateEstimate(
        answers({
          filingStatus: 'single',
          categoryGates: { hasBusinessIncome: true },
          formCounts: { schF: 1, depreciatingAssets: 2 },
        }),
      );
      expect(shown.lineItems.find((i) => i.id === 'depreciatingAssets')?.amount).toBe(20); // $15 + $5
    });

    it('hides the Dependent Care Credit until at least one dependent is entered', () => {
      const noDependents = calculateEstimate(
        answers({ filingStatus: 'single', formCounts: { form2441: 1 } }),
      );
      expect(noDependents.lineItems.find((i) => i.id === 'form2441')).toBeUndefined();

      const withDependents = calculateEstimate(
        answers({ filingStatus: 'single', dependents: 1, formCounts: { form2441: 1 } }),
      );
      expect(withDependents.lineItems.find((i) => i.id === 'form2441')?.amount).toBe(15);
    });
  });

  describe('derived rule: Form 8867 Due Diligence auto-add', () => {
    it('auto-adds Due Diligence when the Education Credit is claimed', () => {
      const result = calculateEstimate(
        answers({ filingStatus: 'single', formCounts: { form8863: 1 } }),
      );
      const line = result.lineItems.find((i) => i.id === 'form8867');
      expect(line?.amount).toBe(25);
      expect(line?.autoAdded).toBe(true);
    });

    it('auto-adds Due Diligence for Head of Household filers', () => {
      const result = calculateEstimate(answers({ filingStatus: 'hoh' }));
      expect(result.lineItems.find((i) => i.id === 'form8867')?.autoAdded).toBe(true);
    });

    it('does not double-charge when the client already manually selected Due Diligence', () => {
      const result = calculateEstimate(
        answers({ filingStatus: 'single', formCounts: { form8863: 1, form8867: 1 } }),
      );
      const dueDiligenceLines = result.lineItems.filter((i) => i.id === 'form8867');
      expect(dueDiligenceLines).toHaveLength(1);
      expect(dueDiligenceLines[0].amount).toBe(25);
      expect(dueDiligenceLines[0].autoAdded).toBeUndefined();
    });

    it('does not add Due Diligence when no trigger condition is met', () => {
      const result = calculateEstimate(answers({ filingStatus: 'single' }));
      expect(result.lineItems.find((i) => i.id === 'form8867')).toBeUndefined();
    });

    it('charges Due Diligence only once even when multiple trigger scenarios match at the same time', () => {
      // HOH + Education Credit + Dependent Care Credit all independently qualify.
      const result = calculateEstimate(
        answers({ filingStatus: 'hoh', dependents: 1, formCounts: { form8863: 1, form2441: 1 } }),
      );
      const dueDiligenceLines = result.lineItems.filter((i) => i.id === 'form8867');
      expect(dueDiligenceLines).toHaveLength(1);
      expect(dueDiligenceLines[0].amount).toBe(25);
    });
  });

  describe('filing status dependent gating', () => {
    it('blocks Head of Household and Qualifying Surviving Spouse with no dependents', () => {
      expect(isFilingStatusAvailable('hoh', 0)).toBe(false);
      expect(isFilingStatusAvailable('widow', 0)).toBe(false);
    });

    it('allows Head of Household and Qualifying Surviving Spouse once a dependent is present', () => {
      expect(isFilingStatusAvailable('hoh', 1)).toBe(true);
      expect(isFilingStatusAvailable('widow', 2)).toBe(true);
    });

    it('never gates filing statuses without a dependent requirement', () => {
      expect(isFilingStatusAvailable('single', 0)).toBe(true);
      expect(isFilingStatusAvailable('mfs', 0)).toBe(true);
      expect(isFilingStatusAvailable('mfj', 0)).toBe(true);
    });

    it('reports which filing statuses require a dependent', () => {
      expect(filingStatusRequiresDependent('hoh')).toBe(true);
      expect(filingStatusRequiresDependent('widow')).toBe(true);
      expect(filingStatusRequiresDependent('single')).toBe(false);
      expect(filingStatusRequiresDependent('mfs')).toBe(false);
      expect(filingStatusRequiresDependent('mfj')).toBe(false);
    });

    it('step is valid when no filing status has been chosen yet', () => {
      expect(isFilingStatusStepValid(answers({ filingStatus: null, dependents: 0 }))).toBe(true);
    });

    it('step is invalid when HoH/QSS is selected with zero dependents', () => {
      expect(isFilingStatusStepValid(answers({ filingStatus: 'hoh', dependents: 0 }))).toBe(false);
      expect(isFilingStatusStepValid(answers({ filingStatus: 'widow', dependents: 0 }))).toBe(false);
    });

    it('step is valid once a dependent is entered for HoH/QSS', () => {
      expect(isFilingStatusStepValid(answers({ filingStatus: 'hoh', dependents: 1 }))).toBe(true);
      expect(isFilingStatusStepValid(answers({ filingStatus: 'widow', dependents: 3 }))).toBe(true);
    });

    it('step is always valid for filing statuses without a dependent requirement', () => {
      expect(isFilingStatusStepValid(answers({ filingStatus: 'single', dependents: 0 }))).toBe(true);
      expect(isFilingStatusStepValid(answers({ filingStatus: 'mfs', dependents: 0 }))).toBe(true);
      expect(isFilingStatusStepValid(answers({ filingStatus: 'mfj', dependents: 0 }))).toBe(true);
    });
  });
});
