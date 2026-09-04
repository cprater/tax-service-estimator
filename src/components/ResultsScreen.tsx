import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  List,
  ListItem,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectEstimate } from '../store/selectors';
import { startOver } from '../store/quizSlice';

export function ResultsScreen() {
  const dispatch = useAppDispatch();
  const estimate = useAppSelector(selectEstimate);

  return (
    <Card>
      <CardContent>
        <Typography variant="h5" gutterBottom>
          Your Estimated Fee
        </Typography>
        <Box sx={{ my: 3, textAlign: 'center' }}>
          <Typography variant="h3" color="primary" sx={{ fontWeight: 700 }}>
            ${estimate.low.toLocaleString()} – ${estimate.high.toLocaleString()}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Estimated range based on the services you selected.
          </Typography>
        </Box>

        <Divider sx={{ mb: 2 }} />

        <Typography variant="subtitle1" gutterBottom>
          Breakdown
        </Typography>
        <List dense disablePadding>
          <ListItem disableGutters sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <ListItemText primary={estimate.baseFee.label} sx={{ flex: '1 1 auto' }} />
            <Typography variant="body2">${estimate.baseFee.amount.toLocaleString()}</Typography>
          </ListItem>
          {estimate.lineItems.map((item) => (
            <ListItem key={item.id} disableGutters sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <ListItemText
                primary={`${item.label}${item.quantity > 1 ? ` × ${item.quantity}` : ''}`}
                sx={{ flex: '1 1 auto' }}
              />
              <Typography variant="body2">${item.amount.toLocaleString()}</Typography>
            </ListItem>
          ))}
        </List>

        <Divider sx={{ my: 2 }} />
        <Stack direction="row" sx={{ mb: 3, justifyContent: 'space-between' }}>
          <Typography variant="subtitle1">Calculated Subtotal</Typography>
          <Typography variant="subtitle1">${estimate.subtotal.toLocaleString()}</Typography>
        </Stack>

        <Alert severity="info" sx={{ mb: 3 }}>
          This is an estimate only, based on typical fees for the services selected. Your final
          quote will be provided by your CPA and may vary based on the complexity of your specific
          tax situation.
        </Alert>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Button variant="contained" color="primary" fullWidth href="mailto:contact@example.com">
            Contact Us About This Estimate
          </Button>
          <Button variant="outlined" color="secondary" fullWidth onClick={() => dispatch(startOver())}>
            Start Over
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
