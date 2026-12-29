import { Box, Card, CardContent, CardMedia, Container, Divider, Grid, Typography } from '@mui/material';
import { Header } from '../components/layout/Header';
import { usePageTitle } from '../hooks/usePageTitle';

interface BrandOption {
  id: string;
  title: string;
  description: string;
  image: string;
}

// Shield + compass logo concepts, for client review only. This page is not
// linked from the main navigation — share its URL directly with the client.
// All concepts use the same horizontal lockup (icon + "Mission Tax Services")
// so they drop straight into the site header with no extra text label needed.
const options: BrandOption[] = [
  {
    id: 'b',
    title: 'Option 1 — Outlined Shield, Compass Needle',
    description:
      'A classic outlined shield with a two-tone compass needle at the center, next to the wordmark. Transparent background, so it blends directly into the header.',
    image: '/brand-concepts/concept-b-compass-mark.svg',
  },
  {
    id: 'd',
    title: 'Option 2 — Solid Navy Shield, Compass Needle',
    description:
      'Same compass mark as Option 1, but set inside a solid navy shield with the needle reversed to gold/cream. Reads a bit bolder and more premium at small sizes.',
    image: '/brand-concepts/concept-d-filled-shield-compass.svg',
  },
  {
    id: 'e',
    title: 'Option 3 — Rounded Shield, Compass Rose',
    description:
      'A softer, more modern shield shape with a four-point compass rose next to the wordmark.',
    image: '/brand-concepts/concept-e-rounded-shield-rose.svg',
  },
  {
    id: 'f',
    title: 'Option 4 — Shield + "M" Monogram Compass',
    description:
      'A more distinctive/ownable mark — the compass needle is shaped into an "M" monogram for Mission, inside a circle and shield.',
    image: '/brand-concepts/concept-f-monogram-compass.svg',
  },
];

export function BrandReviewPage() {
  usePageTitle('Brand Review');
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 6 }}>
      <Container maxWidth="md">
        <Typography variant="h4" align="center" gutterBottom color="primary">
          Logo Concepts — Shield &amp; Compass
        </Typography>
        <Typography variant="body2" align="center" color="text.secondary" sx={{ mb: 5 }}>
          A few directions built around a shield (trust) and compass (mission/direction). Each
          concept is shown on its own, and again as it would actually look in the site's header —
          the site's whole color theme (navy/gold/cream) is matched to the logo. Let us know which
          one you'd like to move forward with, or any tweaks you'd like to see.
        </Typography>

        <Grid container spacing={5}>
          {options.map((option) => (
            <Grid key={option.id} size={12}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>
                {option.title}
              </Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <Card variant="outlined" sx={{ height: '100%' }}>
                    <CardMedia
                      component="img"
                      image={option.image}
                      alt={option.title}
                      sx={{ bgcolor: '#F5F1E8', p: 2, objectFit: 'contain', height: 200 }}
                    />
                    <CardContent>
                      <Typography variant="body2" color="text.secondary">
                        {option.description}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>

                <Grid size={{ xs: 12, sm: 8 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                    In the site header:
                  </Typography>
                  <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, overflow: 'hidden' }}>
                    <Header logoSrc={option.image} disableNav bgcolor="#F5F1E8" />
                  </Box>
                </Grid>
              </Grid>
              <Divider sx={{ mt: 4 }} />
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}
