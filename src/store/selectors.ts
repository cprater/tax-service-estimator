import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from './store';
import { calculateEstimate } from '../pricing/calculator';

export const selectAnswers = (state: RootState) => state.quiz.answers;
export const selectStep = (state: RootState) => state.quiz.step;
export const selectResumedFromSavedProgress = (state: RootState) => state.quiz.resumedFromSavedProgress;

/** Memoized selector: recomputes the price estimate only when answers change. */
export const selectEstimate = createSelector(selectAnswers, (answers) => calculateEstimate(answers));
