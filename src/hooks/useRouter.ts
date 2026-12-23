import {useCallback, useEffect, useState} from 'react';
import type {AppRoute} from '../types/youtube';

function parseLocation(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return {page: 'home'};
  if (clean === '/shorts') return {page: 'shorts'};
  if (clean === '/create' || clean === '/import') return {page: 'import'};
  if (clean === '/profile' || clean === '/account') return {page: 'profile'};
  if (clean.startsWith('/channel/')) {
    const channelId = decodeURIComponent(clean.slice('/channel/'.length));
    if (channelId) {
      return {page: 'channel', channelId};
    }
  }
  return {page: 'profile'};
}

function routeToPath(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '/';
    case 'shorts':
      return '/shorts';
    case 'import':
      return '/create';
    case 'profile':
      return '/profile';
    case 'channel':
      return `/channel/${encodeURIComponent(route.channelId)}`;
  }
}

export function useRouter() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parseLocation(window.location.pathname) : {page: 'profile'},
  );

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseLocation(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((next: AppRoute, replace = false) => {
    const targetPath = routeToPath(next);
    if (replace) {
      window.history.replaceState(null, '', targetPath);
    } else if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
    setRoute(next);
    window.scrollTo({top: 0, behavior: 'auto'});
  }, []);

  const goBack = useCallback(
    (fallback: AppRoute = {page: 'profile'}) => {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        navigate(fallback, true);
      }
    },
    [navigate],
  );

  return {route, navigate, goBack};
}
