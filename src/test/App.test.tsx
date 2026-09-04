import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import quizReducer from '../store/quizSlice';
import App from '../App';

function renderApp() {
  const store = configureStore({ reducer: { quiz: quizReducer } });
  return render(
    <Provider store={store}>
      <App />
    </Provider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

describe('App', () => {
  it('renders the first step (filing status) without crashing', () => {
    renderApp();
    expect(screen.getByText(/Tax Prep Fee Estimator/i)).toBeInTheDocument();
    expect(screen.getByText(/Let's start with the basics/i)).toBeInTheDocument();
  });

  it('navigates through all quiz steps to the results screen', () => {
    renderApp();
    // Step 0: filing status
    const nextButtons = () => screen.getByRole('button', { name: /next|see my estimate/i });
    fireEvent.click(nextButtons()); // -> income
    fireEvent.click(nextButtons()); // -> deductions/credits
    fireEvent.click(nextButtons()); // -> business/rental
    fireEvent.click(nextButtons()); // -> addons
    fireEvent.click(nextButtons()); // -> results

    expect(screen.getByText(/Your Estimated Fee/i)).toBeInTheDocument();
    expect(screen.getAllByText(/\$135/).length).toBeGreaterThan(0); // default single base fee appears in breakdown
  });
});
