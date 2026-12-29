import { createTheme } from '@mui/material/styles';

// Matches the brand logo palette (navy shield + gold compass) so the header,
// buttons, and logo all read as one cohesive color system. See
// src/theme/brand.ts and /brand-review for the source logo concepts.
export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#12294F' }, // brand navy
    secondary: { main: '#C9A227' }, // brand gold
    background: { default: '#ffffff', paper: '#ffffff' },
  },
  typography: {
    fontFamily: '"Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    h4: { fontWeight: 600 },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
  },
  shape: { borderRadius: 8 },
});
