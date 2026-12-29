import { useState } from 'react';
import { AppBar, Box, Button, Drawer, IconButton, List, ListItemButton, ListItemText, Toolbar } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { BRAND, BRAND_CREAM, BRAND_FONT, LOGO_SRC } from '../../theme/brand';
import { NAV_ITEMS } from './navItems';

/** Shared typography so nav links read as part of the same brand family as the logo wordmark. */
const navLinkSx = {
  fontFamily: BRAND_FONT,
  fontWeight: 700,
  letterSpacing: '0.5px',
  color: 'primary.main',
  '&:hover': { color: 'secondary.main', bgcolor: 'transparent' },
};

const activeNavLinkSx = {
  ...navLinkSx,
  color: 'secondary.main',
  position: 'relative' as const,
  '&::after': {
    content: '""',
    position: 'absolute',
    left: 6,
    right: 6,
    bottom: 6,
    height: 2,
    bgcolor: 'secondary.main',
  },
};

/** Mobile drawer items don't have the button's inner padding, so the underline sits closer to the text. */
const activeMobileNavLinkSx = {
  ...navLinkSx,
  color: 'secondary.main',
  display: 'inline-block',
  position: 'relative' as const,
  '&::after': {
    content: '""',
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -4,
    height: 2,
    bgcolor: 'secondary.main',
  },
};

/** The Fee Estimator lives at "/" and is the default/home route. */
function isNavItemActive(itemPath: string, pathname: string) {
  return pathname === itemPath;
}

export interface HeaderProps {
  /** Overrides the default logo — used by the brand-review page to preview candidates. */
  logoSrc?: string;
  /** Renders nav items as inert (non-clickable) labels — used in review previews. */
  disableNav?: boolean;
  /** Overrides the header background — defaults to the brand cream used in the logo artwork. */
  bgcolor?: string;
}

export function Header({ logoSrc = LOGO_SRC, disableNav = false, bgcolor = BRAND_CREAM }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  return (
    <AppBar
      position="static"
      elevation={0}
      sx={{ bgcolor, color: 'primary.main', borderBottom: '1px solid', borderColor: 'divider' }}
    >
      <Toolbar sx={{ gap: 2, py: 1.5, minHeight: { xs: 96, sm: 104 } }}>
        {/* Logo already includes the firm name (horizontal lockup) — no separate text label needed. */}
        <Box
          component={disableNav ? 'div' : RouterLink}
          {...(disableNav ? {} : { to: '/' })}
          sx={{ display: 'flex', alignItems: 'center', flexGrow: 1 }}
        >
          <Box component="img" src={logoSrc} alt={`${BRAND.name} logo`} sx={{ height: 80 }} />
        </Box>

        {/* Desktop nav */}
        <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 1 }}>
          {NAV_ITEMS.map((item) =>
            disableNav ? (
              <Button key={item.label} tabIndex={-1} sx={{ ...navLinkSx, pointerEvents: 'none' }}>
                {item.label}
              </Button>
            ) : (
              <Button
                key={item.label}
                sx={isNavItemActive(item.to, pathname) ? activeNavLinkSx : navLinkSx}
                component={item.external ? 'a' : RouterLink}
                {...(item.external ? { href: item.to, target: '_blank', rel: 'noopener' } : { to: item.to })}
                endIcon={item.external ? <OpenInNewIcon fontSize="small" /> : undefined}
              >
                {item.label}
              </Button>
            ),
          )}
        </Box>

        {/* Mobile nav toggle */}
        <IconButton
          sx={{ display: { xs: 'inline-flex', md: 'none' }, color: 'primary.main' }}
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
        >
          <MenuIcon />
        </IconButton>
      </Toolbar>

      <Drawer anchor="right" open={mobileOpen} onClose={() => setMobileOpen(false)}>
        <List sx={{ width: 240 }}>
          {NAV_ITEMS.map((item) => (
            <ListItemButton
              key={item.label}
              component={item.external ? 'a' : RouterLink}
              {...(item.external
                ? { href: item.to, target: '_blank', rel: 'noopener' }
                : { to: item.to })}
              onClick={() => setMobileOpen(false)}
            >
              <ListItemText
                primary={item.label}
                slotProps={{ primary: { sx: isNavItemActive(item.to, pathname) ? activeMobileNavLinkSx : navLinkSx } }}
              />
            </ListItemButton>
          ))}
        </List>
      </Drawer>
    </AppBar>
  );
}
