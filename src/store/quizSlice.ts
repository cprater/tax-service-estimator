import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { createInitialAnswers } from '../pricing/calculator';
import type { QuizAnswers } from '../pricing/types';
import { loadPersistedState } from './persistence';

export interface QuizState {
  answers: QuizAnswers;
  step: number;
  resumedFromSavedProgress: boolean;
}

function getInitialState(): QuizState {
  const persisted = loadPersistedState();
  if (persisted) {
    return { answers: persisted.answers, step: persisted.step, resumedFromSavedProgress: true };
  }
  return { answers: createInitialAnswers(), step: 0, resumedFromSavedProgress: false };
}

const quizSlice = createSlice({
  name: 'quiz',
  initialState: getInitialState(),
  reducers: {
    setFilingStatus(state, action: PayloadAction<QuizAnswers['filingStatus']>) {
      state.answers.filingStatus = action.payload;
    },
    setDependents(state, action: PayloadAction<number>) {
      state.answers.dependents = Math.max(0, action.payload);
    },
    setW2Count(state, action: PayloadAction<number>) {
      state.answers.w2Count = Math.max(0, action.payload);
    },
    setFormCount(state, action: PayloadAction<{ formId: string; count: number }>) {
      state.answers.formCounts[action.payload.formId] = Math.max(0, action.payload.count);
    },
    setCategoryGate(state, action: PayloadAction<{ gateId: string; value: boolean }>) {
      state.answers.categoryGates[action.payload.gateId] = action.payload.value;
    },
    setStateReturn(state, action: PayloadAction<boolean>) {
      state.answers.stateReturn = action.payload;
    },
    setRushFee(state, action: PayloadAction<boolean>) {
      state.answers.rushFee = action.payload;
    },
    setCreditCardFee(state, action: PayloadAction<boolean>) {
      state.answers.creditCardFee = action.payload;
    },
    goToStep(state, action: PayloadAction<number>) {
      state.step = action.payload;
    },
    nextStep(state) {
      state.step += 1;
    },
    prevStep(state) {
      state.step = Math.max(0, state.step - 1);
    },
    startOver(state) {
      state.answers = createInitialAnswers();
      state.step = 0;
      state.resumedFromSavedProgress = false;
    },
    dismissResumeNotice(state) {
      state.resumedFromSavedProgress = false;
    },
  },
});

export const {
  setFilingStatus,
  setDependents,
  setW2Count,
  setFormCount,
  setCategoryGate,
  setStateReturn,
  setRushFee,
  setCreditCardFee,
  goToStep,
  nextStep,
  prevStep,
  startOver,
  dismissResumeNotice,
} = quizSlice.actions;

export default quizSlice.reducer;
