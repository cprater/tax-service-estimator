import { useEffect } from 'react';
import { BRAND } from '../theme/brand';

/** Sets the browser tab title for the current page, formatted as "<page> | <firm name>". */
export function usePageTitle(pageTitle?: string) {
  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} | ${BRAND.name}` : BRAND.name;
  }, [pageTitle]);
}
