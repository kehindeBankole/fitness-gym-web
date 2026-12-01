import { Title } from '@solidjs/meta';
import { Loading, onSettled } from 'solid-js';
import { LoadingBlock } from '~/components/app/common';
import {
  ErrorBoundary,
  reloadForStaleBuild,
  trackNavigationTargets,
} from '~/components/app/error-boundary';
import { Toaster } from '~/components/ui/sonner';
import { pageTitle } from '~/lib/gym';
import { loadMe } from '~/lib/session';
import { Router } from './router';
import './App.css';

export default function App() {
  onSettled(() => {
    void loadMe();
    const onPreloadError = (e: Event) => {
      if (reloadForStaleBuild()) e.preventDefault();
    };
    window.addEventListener('vite:preloadError', onPreloadError);
    const stopTracking = trackNavigationTargets();
    return () => {
      window.removeEventListener('vite:preloadError', onPreloadError);
      stopTracking();
    };
  });
  return (
    <Router>
      {(props) => (
        <>
          <Title>{pageTitle()}</Title>
          <ErrorBoundary>
            <Loading
              fallback={
                <main class="mx-auto max-w-md p-6">
                  <LoadingBlock />
                </main>
              }
            >
              {props.children}
            </Loading>
          </ErrorBoundary>
          <Toaster position="top-center" />
        </>
      )}
    </Router>
  );
}
