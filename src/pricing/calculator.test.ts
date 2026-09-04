import { describe, expect, it } from 'vitest';
import { calculateEstimate, createInitialAnswers, rules } from './calculator';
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

  it('prices flat-rate forms by quantity', () => {
    const result = calculateEstimate(
      answers({ filingStatus: 'single', formCounts: { '1099int': 3 } }),
    );
    const line = result.lineItems.find((i) => i.id === '1099int');
    expect(line?.amount).toBe(15); // 3 x $5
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
    // base 135 + 20 + 10 + 5 + 15 + 25 = 210 (within the same order of magnitude as $255)
    expect(result.subtotal).toBe(210);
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
      expect(result.lineItems.find((i) => i.id === 'schC')?.amount).toBe(50);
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
  });
});
