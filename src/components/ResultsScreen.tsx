import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Collapse,
  Divider,
  List,
  ListItem,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectEstimate } from '../store/selectors';
import { startOver } from '../store/quizSlice';

export function ResultsScreen() {
  const dispatch = useAppDispatch();
  const estimate = useAppSelector(selectEstimate);
  const [showDetails, setShowDetails] = useState(false);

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

        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="subtitle1" gutterBottom>
            Services Included
          </Typography>
          <Stack
            direction="row"
            spacing={0.5}
            onClick={() => setShowDetails((prev) => !prev)}
            sx={{
              alignItems: 'center',
              cursor: 'pointer',
              userSelect: 'none',
              color: 'primary.main',
              '&:hover': { opacity: 0.75 },
            }}
          >
            <Typography
              variant="caption"
              sx={{ fontWeight: 600, letterSpacing: 0.5, textTransform: 'uppercase' }}
            >
              Itemized Pricing
            </Typography>
            <ExpandMoreIcon
              fontSize="small"
              sx={{
                transition: 'transform 0.2s ease',
                transform: showDetails ? 'rotate(180deg)' : 'rotate(0deg)',
              }}
            />
          </Stack>
        </Stack>
        <List dense disablePadding>
          <ListItem disableGutters sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <ListItemText primary="Services Selected" sx={{ flex: '1 1 auto' }} />
            <Typography variant="body2" color="text.secondary">
              {estimate.lineItems.length + 1} item{estimate.lineItems.length === 0 ? '' : 's'}
            </Typography>
          </ListItem>
        </List>
        <Collapse in={showDetails} unmountOnExit>
          <List dense disablePadding>
            <ListItem disableGutters sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <ListItemText primary={estimate.baseFee.label} sx={{ flex: '1 1 auto' }} />
              <Typography variant="body2" sx={{ pl: 2, whiteSpace: 'nowrap' }}>
                ${estimate.baseFee.amount.toLocaleString()}
              </Typography>
            </ListItem>
            {estimate.lineItems.map((item) => (
              <ListItem key={item.id} disableGutters sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <ListItemText
                  primary={`${item.label}${item.quantity > 1 ? ` × ${item.quantity}` : ''}`}
                  sx={{ flex: '1 1 auto' }}
                />
                <Typography variant="body2" sx={{ pl: 2, whiteSpace: 'nowrap' }}>
                  ${item.amount.toLocaleString()}
                </Typography>
              </ListItem>
            ))}
          </List>
          <Divider sx={{ my: 2 }} />
          <Stack direction="row" sx={{ mb: 3, justifyContent: 'space-between' }}>
            <Typography variant="subtitle1">Calculated Subtotal</Typography>
            <Typography variant="subtitle1">${estimate.subtotal.toLocaleString()}</Typography>
          </Stack>
        </Collapse>
        {!showDetails && <Box sx={{ mb: 3 }} />}

        <Alert severity="info" sx={{ mb: 3 }}>
          This is an estimate only, based on typical fees for the services selected. Your final
          quote will be provided by your CPA and may vary based on the complexity of your specific
          tax situation.
        </Alert>

        <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
          <Button
            variant="contained"
            color="primary"
            size="large"
            fullWidth
            href="mailto:contact@example.com"
            sx={{ py: 1.5, fontWeight: 700 }}
          >
            Contact Us About This Estimate
          </Button>
          <Button
            variant="text"
            color="inherit"
            size="small"
            onClick={() => dispatch(startOver())}
            sx={{ color: 'text.secondary', textDecoration: 'underline' }}
          >
            Start Over
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
