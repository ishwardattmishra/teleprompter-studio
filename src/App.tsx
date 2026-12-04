import { useState, useEffect, useCallback } from 'react';
import { LandingPage } from './components/LandingPage';
import { StudioPage } from './components/StudioPage';
import { TermsModal } from './components/TermsModal';
import { useLocalStorage } from './hooks/useLocalStorage';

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
  const [termsAccepted, setTermsAccepted] = useLocalStorage<boolean>(
    'teleprompter_terms_accepted_v1',
    false,
  );
  const [showTermsPrompt, setShowTermsPrompt] = useState(false);

  useEffect(() => {
    document.title =
      route === 'studio' && termsAccepted
        ? 'Studio — Teleprompter Studio (100% Offline 4K Recorder)'
        : 'Teleprompter Studio — Free 100% Offline 4K Teleprompter & MP4 Recorder';
  }, [route, termsAccepted]);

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

  const handleRequestStudio = useCallback(() => {
    if (termsAccepted) {
      navigateTo('studio');
    } else {
      setShowTermsPrompt(true);
    }
  }, [navigateTo, termsAccepted]);

  const handleAcceptTerms = useCallback(() => {
    setTermsAccepted(true);
    setShowTermsPrompt(false);
    navigateTo('studio');
  }, [navigateTo, setTermsAccepted]);

  const handleCancelTerms = useCallback(() => {
    setShowTermsPrompt(false);
    if (route === 'studio') {
      navigateTo('landing');
    }
  }, [navigateTo, route]);

  // Direct visits to /studio without accepted terms must accept before camera/studio mounts
  const needsGateOnDirectStudio = route === 'studio' && !termsAccepted;

  return (
    <>
      {route === 'studio' && termsAccepted ? (
        <StudioPage onBackToHome={() => navigateTo('landing')} />
      ) : (
        <LandingPage onStartRecording={handleRequestStudio} />
      )}

      <TermsModal
        isOpen={showTermsPrompt || needsGateOnDirectStudio}
        onAccept={handleAcceptTerms}
        onCancel={handleCancelTerms}
      />
    </>
  );
}

export default App;
