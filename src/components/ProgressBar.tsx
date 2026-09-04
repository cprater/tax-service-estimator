import { LinearProgress, Box, Typography } from '@mui/material';

interface ProgressBarProps {
  currentStep: number;
  totalSteps: number;
}

export function ProgressBar({ currentStep, totalSteps }: ProgressBarProps) {
  const value = Math.min(100, (currentStep / (totalSteps - 1)) * 100);
  return (
    <Box sx={{ width: '100%', mb: 3 }}>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
        Step {Math.min(currentStep + 1, totalSteps)} of {totalSteps}
      </Typography>
      <LinearProgress variant="determinate" value={value} color="secondary" />
    </Box>
  );
}
