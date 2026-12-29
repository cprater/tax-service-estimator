import { DRAKE_PORTAL_URL } from '../../theme/brand';

export interface NavItem {
  label: string;
  to: string;
  external?: boolean;
}

/** Shared nav items for both the header and footer, so they never drift apart. */
export const NAV_ITEMS: NavItem[] = [
  { label: 'Fee Estimator', to: '/' },
  { label: 'About Us', to: '/about' },
  { label: "What's New This Year", to: '/whats-new' },
  { label: 'Client Portal', to: DRAKE_PORTAL_URL, external: true },
];
