import { Box, Container, Divider, Grid, Link as MuiLink, Stack, Typography } from '@mui/material';
import { BRAND } from '../../theme/brand';

export function Footer() {
  return (
    <Box component="footer" sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', mt: 'auto', py: 5 }}>
      <Container maxWidth="md">
        <Grid container spacing={4}>
          <Grid size={12}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
              {BRAND.legalName}
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.85, mb: 2 }}>
              {BRAND.mission}
            </Typography>
            <Stack spacing={0.5}>
              {BRAND.address.map((line) => (
                <Typography key={line} variant="body2">
                  {line}
                </Typography>
              ))}
              <Typography variant="body2">
                <MuiLink href={BRAND.phoneHref} color="inherit" underline="hover">
                  {BRAND.phone}
                </MuiLink>
              </Typography>
              <Typography variant="body2">
                <MuiLink href={`mailto:${BRAND.email}`} color="inherit" underline="hover">
                  {BRAND.email}
                </MuiLink>
              </Typography>
            </Stack>
          </Grid>
        </Grid>

        <Divider sx={{ my: 3, borderColor: 'rgba(255,255,255,0.2)' }} />
        <Typography variant="caption" sx={{ opacity: 0.7 }}>
          &copy; {new Date().getFullYear()} {BRAND.legalName}. All rights reserved.
        </Typography>
      </Container>
    </Box>
  );
}
