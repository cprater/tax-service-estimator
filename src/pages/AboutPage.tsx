import { Box, Container, Typography } from '@mui/material';
import { BRAND } from '../theme/brand';
import { usePageTitle } from '../hooks/usePageTitle';

export function AboutPage() {
  usePageTitle('About Us');
  return (
    <Box sx={{ py: 6 }}>
      <Container maxWidth="sm">
        <Typography variant="h4" align="center" gutterBottom color="primary">
          About Us
        </Typography>
        <Typography variant="body1" align="center" color="text.secondary" sx={{ mb: 2 }}>
          {BRAND.mission}
        </Typography>
        <Typography variant="body2" align="center" color="text.secondary">
          Content for this page is coming soon — let us know what you'd like clients to see here
          (firm history, staff bios, credentials, photos, etc.) and we'll add it.
        </Typography>
      </Container>
    </Box>
  );
}
