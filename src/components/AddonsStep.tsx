import { Alert, Card, CardContent, FormControlLabel, Stack, Switch, Typography } from '@mui/material';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectAnswers } from '../store/selectors';
import { setStateReturn, setRushFee, setCreditCardFee } from '../store/quizSlice';
import { rules, isConditionMet } from '../pricing/calculator';
import { CategoryStep } from './CategoryStep';

export function AddonsStep() {
  const dispatch = useAppDispatch();
  const answers = useAppSelector(selectAnswers);

  const dueDiligenceRule = rules.derivedRules.find((r) => r.addFormId === 'form8867');
  const dueDiligenceAutoAdded =
    dueDiligenceRule &&
    (answers.formCounts.form8867 ?? 0) === 0 &&
    isConditionMet(dueDiligenceRule.when, answers);

  return (
    <>
      <CategoryStep categoryId="other" />
      {dueDiligenceAutoAdded && (
        <Alert severity="info" sx={{ mt: 2 }}>
          Form 8867 (Due Diligence) will be automatically included based on your other selections
          (Education Credit, Dependent Care Credit, or Head of Household filing status).
        </Alert>
      )}
      <Card sx={{ mt: 2 }}>
        <CardContent>
          <Typography variant="h5" gutterBottom>
            Additional Services
          </Typography>
          <Stack spacing={1}>
            <FormControlLabel
              control={
                <Switch
                  checked={answers.stateReturn}
                  onChange={(e) => dispatch(setStateReturn(e.target.checked))}
                />
              }
              label={`${rules.flatAddons.stateReturn.label} (+$${rules.flatAddons.stateReturn.price})`}
            />
            <FormControlLabel
              control={
                <Switch checked={answers.rushFee} onChange={(e) => dispatch(setRushFee(e.target.checked))} />
              }
              label={`${rules.flatAddons.rushFee.label} (+$${rules.flatAddons.rushFee.price})`}
            />
            <FormControlLabel
              control={
                <Switch
                  checked={answers.creditCardFee}
                  onChange={(e) => dispatch(setCreditCardFee(e.target.checked))}
                />
              }
              label={`Paying by Credit Card (+${rules.percentAddons.creditCardFee.percent}% processing fee)`}
            />
          </Stack>
        </CardContent>
      </Card>
    </>
  );
}
