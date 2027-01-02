import { useMemo, useState, type JSX } from 'react';
import { Box, Button, Container, Snackbar, Stack, Typography } from '@mui/material';
import { useAppDispatch, useAppSelector } from './store/hooks';
import { usePageTitle } from './hooks/usePageTitle';
import { selectAnswers, selectResumedFromSavedProgress, selectStep } from './store/selectors';
import { nextStep, prevStep, dismissResumeNotice } from './store/quizSlice';
import { rules, isFilingStatusStepValid } from './pricing/calculator';
import { FilingStatusStep } from './components/FilingStatusStep';
import { CategoryStep } from './components/CategoryStep';
import { AddonsStep } from './components/AddonsStep';
import { ResultsScreen } from './components/ResultsScreen';
import { ProgressBar } from './components/ProgressBar';

// Steps: 0 = filing status/dependents/W-2, 1..N-2 = each priced category
// (except "other", handled by AddonsStep), N-1 = add-ons, N = results.
function buildSteps() {
  const priceableCategories = rules.categories.filter((c) => c.id !== 'other');
  const steps: { key: string; render: () => JSX.Element }[] = [
    { key: 'filingStatus', render: () => <FilingStatusStep /> },
    ...priceableCategories.map((c) => ({
      key: c.id,
      render: () => <CategoryStep categoryId={c.id} />,
    })),
    { key: 'addons', render: () => <AddonsStep /> },
  ];
  return steps;
}

function App() {
  usePageTitle('Fee Estimator');
  const dispatch = useAppDispatch();
  const step = useAppSelector(selectStep);
  const answers = useAppSelector(selectAnswers);
  const resumedFromSavedProgress = useAppSelector(selectResumedFromSavedProgress);
  const steps = useMemo(buildSteps, []);
  const isResultsStep = step >= steps.length;
  const [showResumeSnackbar, setShowResumeSnackbar] = useState(resumedFromSavedProgress);
  const canAdvance = step !== 0 || isFilingStatusStepValid(answers);

  return (
    <>
      <Box sx={{ bgcolor: 'background.default', py: 6 }}>
        <Container maxWidth="sm">
          <Typography variant="h4" align="center" gutterBottom color="primary">
            Tax Prep Fee Estimator
          </Typography>
          <Typography variant="body2" align="center" color="text.secondary" sx={{ mb: 4 }}>
            Answer a few quick questions to get an estimated fee range for your tax preparation.
          </Typography>

          {!isResultsStep && <ProgressBar currentStep={step} totalSteps={steps.length} />}

          {isResultsStep ? <ResultsScreen /> : steps[step].render()}

          {!isResultsStep && (
            <Stack direction="row" sx={{ mt: 3, justifyContent: 'space-between' }}>
              <Button disabled={step === 0} onClick={() => dispatch(prevStep())}>
                Back
              </Button>
              <Button variant="contained" disabled={!canAdvance} onClick={() => dispatch(nextStep())}>
                {step === steps.length - 1 ? 'See My Estimate' : 'Next'}
              </Button>
            </Stack>
          )}
        </Container>
      </Box>

      <Snackbar
        open={showResumeSnackbar}
        autoHideDuration={5000}
        onClose={() => {
          setShowResumeSnackbar(false);
          dispatch(dismissResumeNotice());
        }}
        message="Welcome back! We restored your saved progress."
      />
    </>
  );
}

export default App;
