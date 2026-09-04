import { configureStore } from '@reduxjs/toolkit';
import quizReducer from './quizSlice';
import { savePersistedState, clearPersistedState } from './persistence';
import { rules } from '../pricing/calculator';

export const store = configureStore({
  reducer: {
    quiz: quizReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Persist quiz progress to localStorage on every relevant state change, so a
// user can close the tab/browser and resume later (see PLAN.md).
store.subscribe(() => {
  const { quiz } = store.getState();
  const hasNoProgress =
    quiz.step === 0 && Object.keys(quiz.answers.formCounts).length === 0 && !quiz.answers.filingStatus;
  if (hasNoProgress) {
    clearPersistedState();
    return;
  }
  savePersistedState({ version: rules.version, answers: quiz.answers, step: quiz.step });
});
