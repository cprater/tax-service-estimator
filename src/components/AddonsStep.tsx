import { Card, CardContent, FormControlLabel, Stack, Switch, Typography } from '@mui/material';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectAnswers } from '../store/selectors';
import { setStateReturn, setRushFee } from '../store/quizSlice';
import { rules } from '../pricing/calculator';
import { CategoryStep } from './CategoryStep';

export function AddonsStep() {
  const dispatch = useAppDispatch();
  const answers = useAppSelector(selectAnswers);

  return (
    <>
      <CategoryStep categoryId="other" />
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
          </Stack>
        </CardContent>
      </Card>
    </>
  );
}
