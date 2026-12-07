import { useState, useEffect, useCallback } from 'react';
import { LandingPage } from './components/LandingPage';
import { StudioPage } from './components/StudioPage';
import { TeleprompterOnlyPage } from './components/TeleprompterOnlyPage';
import { TermsModal } from './components/TermsModal';
import { useLocalStorage } from './hooks/useLocalStorage';
import './types/desktop';

type AppRoute = 'landing' | 'studio' | 'prompter';

function isRunningInDesktopApp(): boolean {
  return typeof window !== 'undefined' && Boolean(window.desktopBridge?.isDesktopApp ?? window.desktopBridge);
}

function resolveRouteFromLocation(): AppRoute {
  if (typeof window === 'undefined') return 'landing';
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/studio' || window.location.hash === '#/studio') {
    return 'studio';
  }
  if (
    isRunningInDesktopApp() &&
    (path === '/prompter' || window.location.hash === '#/prompter')
  ) {
    return 'prompter';
  }
  return 'landing';
}

export function App() {
  const isDesktopApp = isRunningInDesktopApp();
  const [route, setRoute] = useState<AppRoute>(resolveRouteFromLocation);
  const [termsAccepted, setTermsAccepted] = useLocalStorage<boolean>(
    'teleprompter_terms_accepted_v1',
    false,
  );
  const [pendingTarget, setPendingTarget] = useState<'studio' | 'prompter' | null>(null);

  // If a browser user lands on /prompter directly, normalize URL back to /
  useEffect(() => {
    if (!isDesktopApp && window.location.pathname.replace(/\/+$/, '') === '/prompter') {
      window.history.replaceState({}, '', '/');
      setRoute('landing');
    }
  }, [isDesktopApp]);

  useEffect(() => {
    if (route === 'studio' && termsAccepted) {
      document.title = 'Studio — Teleprompter Studio (100% Offline 4K Recorder)';
    } else if (route === 'prompter' && isDesktopApp && termsAccepted) {
      document.title = 'Teleprompter Only — Teleprompter Studio';
    } else {
      document.title =
        'Teleprompter Studio — Free 100% Offline 4K Teleprompter & MP4 Recorder';
    }
  }, [isDesktopApp, route, termsAccepted]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(resolveRouteFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = useCallback(
    (target: AppRoute) => {
      const safeTarget: AppRoute =
        target === 'prompter' && !isDesktopApp ? 'landing' : target;
      const nextPath =
        safeTarget === 'studio'
          ? '/studio'
          : safeTarget === 'prompter'
            ? '/prompter'
            : '/';
      if (window.location.pathname !== nextPath) {
        window.history.pushState({}, '', nextPath);
      }
      setRoute(safeTarget);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [isDesktopApp],
  );

  const handleRequestProtectedRoute = useCallback(
    (target: 'studio' | 'prompter') => {
      if (target === 'prompter' && !isDesktopApp) return;
      if (termsAccepted) {
        navigateTo(target);
      } else {
        setPendingTarget(target);
      }
    },
    [isDesktopApp, navigateTo, termsAccepted],
  );

  const handleAcceptTerms = useCallback(() => {
    setTermsAccepted(true);
    const dest: AppRoute =
      pendingTarget ?? (route === 'prompter' && isDesktopApp ? 'prompter' : 'studio');
    setPendingTarget(null);
    navigateTo(dest);
  }, [isDesktopApp, navigateTo, pendingTarget, route, setTermsAccepted]);

  const handleCancelTerms = useCallback(() => {
    setPendingTarget(null);
    if (route === 'studio' || route === 'prompter') {
      navigateTo('landing');
    }
  }, [navigateTo, route]);

  const needsGateOnDirectProtectedRoute =
    (route === 'studio' || (route === 'prompter' && isDesktopApp)) && !termsAccepted;

  return (
    <>
      {route === 'studio' && termsAccepted ? (
        <StudioPage
          onBackToHome={() => navigateTo('landing')}
          onSwitchToPrompterOnly={
            isDesktopApp ? () => navigateTo('prompter') : undefined
          }
        />
      ) : route === 'prompter' && isDesktopApp && termsAccepted ? (
        <TeleprompterOnlyPage
          onBackToHome={() => navigateTo('landing')}
          onSwitchToCameraStudio={() => navigateTo('studio')}
        />
      ) : (
        <LandingPage
          onStartRecording={() => handleRequestProtectedRoute('studio')}
          onOpenTeleprompterOnly={
            isDesktopApp ? () => handleRequestProtectedRoute('prompter') : undefined
          }
        />
      )}

      <TermsModal
        isOpen={pendingTarget !== null || needsGateOnDirectProtectedRoute}
        onAccept={handleAcceptTerms}
        onCancel={handleCancelTerms}
      />
    </>
  );
}

export default App;
