import type { QuizAnswers } from '../pricing/types';
import { rules } from '../pricing/calculator';

const STORAGE_KEY = 'cpa-quiz-progress';

export interface PersistedState {
  version: number;
  answers: QuizAnswers;
  step: number;
}

/** Loads saved quiz progress from localStorage, if present and compatible. */
export function loadPersistedState(): PersistedState | undefined {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as PersistedState;
    if (parsed.version !== rules.version) {
      // Pricing rules schema changed since this was saved — discard it
      // rather than risk applying stale/incompatible answers.
      window.localStorage.removeItem(STORAGE_KEY);
      return undefined;
    }
    return parsed;
  } catch {
    return undefined;
  }
}

export function savePersistedState(state: PersistedState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // localStorage may be unavailable (private browsing, quota, etc.) —
    // fail silently since progress-saving is a convenience, not critical.
  }
}

export function clearPersistedState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
