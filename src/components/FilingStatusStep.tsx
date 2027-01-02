import { Box, Card, CardContent, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectAnswers } from '../store/selectors';
import { setFilingStatus, setDependents, setW2Count } from '../store/quizSlice';
import { isFilingStatusAvailable, rules } from '../pricing/calculator';
import type { FilingStatus } from '../pricing/types';

export function FilingStatusStep() {
  const dispatch = useAppDispatch();
  const answers = useAppSelector(selectAnswers);
  const filingStatusError =
    answers.filingStatus != null && !isFilingStatusAvailable(answers.filingStatus, answers.dependents);

  return (
    <Card>
      <CardContent>
        <Typography variant="h5" gutterBottom>
          Let's start with the basics
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Your filing status and household info affects the base fee for your return.
        </Typography>
        <Stack spacing={3}>
          <TextField
            select
            label="Filing Status"
            value={answers.filingStatus ?? ''}
            onChange={(e) => dispatch(setFilingStatus(e.target.value as FilingStatus))}
            fullWidth
            error={filingStatusError}
            helperText={
              filingStatusError
                ? 'This filing status requires at least one dependent. Please enter your number of dependents below.'
                : 'Head of Household and Qualifying Surviving Spouse require at least one dependent.'
            }
          >
            {Object.entries(rules.filingStatusLabels).map(([key, label]) => (
              <MenuItem key={key} value={key}>
                {label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Number of Dependents"
            type="number"
            value={answers.dependents}
            onChange={(e) => dispatch(setDependents(Number(e.target.value)))}
            onFocus={(e) => e.target.select()}
            slotProps={{ htmlInput: { min: 0 } }}
            fullWidth
            helperText="Collected for context only — does not currently affect price."
          />
          <Box>
            <TextField
              label="Number of W-2s"
              type="number"
              value={answers.w2Count}
              onChange={(e) => dispatch(setW2Count(Number(e.target.value)))}
              onFocus={(e) => e.target.select()}
              slotProps={{ htmlInput: { min: 0 } }}
              fullWidth
            />
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}
