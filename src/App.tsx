import { useState, useEffect, useCallback } from 'react';
import { LandingPage } from './components/LandingPage';
import { StudioPage } from './components/StudioPage';

type AppRoute = 'landing' | 'studio';

function resolveRouteFromLocation(): AppRoute {
  if (typeof window === 'undefined') return 'landing';
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/studio' || window.location.hash === '#/studio') {
    return 'studio';
  }
  return 'landing';
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(resolveRouteFromLocation);

  useEffect(() => {
    document.title =
      route === 'studio'
        ? 'Studio — Teleprompter Studio (100% Offline 4K Recorder)'
        : 'Teleprompter Studio — Free 100% Offline 4K Teleprompter & MP4 Recorder';
  }, [route]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(resolveRouteFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = useCallback((target: AppRoute) => {
    const nextPath = target === 'studio' ? '/studio' : '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  if (route === 'studio') {
    return <StudioPage onBackToHome={() => navigateTo('landing')} />;
  }

  return <LandingPage onStartRecording={() => navigateTo('studio')} />;
}

export default App;
