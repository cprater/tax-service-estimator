import { Box, Container, Typography } from '@mui/material';
import { usePageTitle } from '../hooks/usePageTitle';

export function WhatsNewPage() {
  usePageTitle("What's New This Year");
  return (
    <Box sx={{ py: 6 }}>
      <Container maxWidth="sm">
        <Typography variant="h4" align="center" gutterBottom color="primary">
          New in Tax This Year
        </Typography>
        <Typography variant="body2" align="center" color="text.secondary">
          Content for this page is coming soon — this will summarize what's changed for the
          current tax season (e.g. from the IRS "What's New" bulletins), with prior years kept
          available for reference.
        </Typography>
      </Container>
    </Box>
  );
}
