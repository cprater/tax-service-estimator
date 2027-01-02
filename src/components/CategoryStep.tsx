import { Card, CardContent, FormControlLabel, Grid, Switch, TextField, Typography } from '@mui/material';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectAnswers } from '../store/selectors';
import { setFormCount, setCategoryGate } from '../store/quizSlice';
import { rules, isFormVisible, isCategoryUnlocked } from '../pricing/calculator';

interface CategoryStepProps {
  categoryId: string;
}

export function CategoryStep({ categoryId }: CategoryStepProps) {
  const dispatch = useAppDispatch();
  const answers = useAppSelector(selectAnswers);
  const category = rules.categories.find((c) => c.id === categoryId);
  const unlocked = isCategoryUnlocked(categoryId, answers);
  const visibleForms = rules.forms.filter((f) => f.category === categoryId && isFormVisible(f, answers));

  return (
    <Card>
      <CardContent>
        <Typography variant="h5" gutterBottom>
          {category?.label}
        </Typography>

        {category?.gateQuestion && (
          <FormControlLabel
            sx={{ mb: unlocked ? 2 : 0 }}
            control={
              <Switch
                checked={unlocked}
                onChange={(e) =>
                  dispatch(setCategoryGate({ gateId: category.gateQuestion!.id, value: e.target.checked }))
                }
              />
            }
            label={category.gateQuestion.label}
          />
        )}

        {unlocked && (
          <>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Enter how many of each document/form apply. Leave at 0 if none.
            </Typography>
            <Grid container spacing={2}>
              {visibleForms.map((form) => (
                <Grid size={{ xs: 12, sm: 6 }} key={form.id}>
                  <TextField
                    label={form.label}
                    type="number"
                    fullWidth
                    value={answers.formCounts[form.id] ?? 0}
                    onChange={(e) =>
                      dispatch(setFormCount({ formId: form.id, count: Number(e.target.value) }))
                    }
                    onFocus={(e) => e.target.select()}
                    slotProps={{ htmlInput: { min: 0, ...(form.maxCount != null ? { max: form.maxCount } : {}) } }}
                  />
                </Grid>
              ))}
            </Grid>
          </>
        )}
      </CardContent>
    </Card>
  );
}
