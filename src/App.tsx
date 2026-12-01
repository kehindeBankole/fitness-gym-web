import { Title } from '@solidjs/meta';
import { Loading, onSettled } from 'solid-js';
import { LoadingBlock } from '~/components/app/common';
import { ErrorBoundary, reloadForStaleBuild } from '~/components/app/error-boundary';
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
    return () => window.removeEventListener('vite:preloadError', onPreloadError);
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
