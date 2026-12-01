import type { JSX } from '@solidjs/web';
import { Errored, onSettled } from 'solid-js';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';

const RELOAD_KEY = 'gym.staleBuildReloadAt';
const RELOAD_COOLDOWN_MS = 30_000;

/**
 * A newer deploy replaced the code files this tab was loaded with. Cloudflare Pages answers a
 * missing file with index.html, so the browser reports a failed or wrong-type module import.
 */
export const isStaleBuild = (err: unknown) =>
  /dynamically imported module|Importing a module script failed|error loading dynamically imported|MIME type|Unable to preload CSS|Failed to fetch dynamically/i.test(
    String((err as { message?: unknown })?.message ?? err),
  );

/** Reload to pick up the new deploy, at most once per 30 s so a real outage can't loop. */
export function reloadForStaleBuild() {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (Date.now() - last < RELOAD_COOLDOWN_MS) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return false;
  }
  if (lastClickedPath && lastClickedPath !== location.pathname + location.search) {
    location.assign(lastClickedPath);
  } else {
    location.reload();
  }
  return true;
}

let lastClickedPath: string | null = null;

/** Remember in-app link clicks, so a stale-build reload lands on the page that was asked for. */
export function trackNavigationTargets() {
  const onClick = (e: MouseEvent) => {
    const a = (e.target as Element | null)?.closest?.('a[href]');
    if (!(a instanceof HTMLAnchorElement) || a.origin !== location.origin) return;
    lastClickedPath = a.pathname + a.search;
  };
  document.addEventListener('click', onClick, true);
  return () => document.removeEventListener('click', onClick, true);
}

export function ErrorScreen(props: { error: unknown; reset: () => void; compact?: boolean }) {
  onSettled(() => {
    if (isStaleBuild(props.error)) reloadForStaleBuild();
  });
  return (
    <section
      role="alert"
      class={[
        'mx-auto flex max-w-md flex-col items-center px-4 text-center',
        props.compact ? 'py-16' : 'min-h-dvh justify-center',
      ]}
    >
      <span class="inline-flex size-16 items-center justify-center rounded-full bg-neutral/12 text-neutral">
        <Icon name="alert" class="size-8" />
      </span>
      <h1 class="mt-5 font-display text-[32px] leading-none font-bold">Something went wrong</h1>
      <p class="mt-2 text-muted-foreground">
        This page couldn't load. Try again, or reload the app if it keeps happening.
      </p>
      <div class="mt-6 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
        <Button class="h-12 rounded-full px-6" onClick={() => props.reset()}>
          Try again
        </Button>
        <Button variant="outline" class="h-12 rounded-full px-6" onClick={() => location.reload()}>
          Reload app
        </Button>
      </div>
      <details class="mt-6 w-full text-left text-xs text-muted-foreground">
        <summary class="cursor-pointer">Details</summary>
        <pre class="mt-2 overflow-x-auto rounded-input bg-muted p-3 whitespace-pre-wrap">
          {String((props.error as { message?: unknown })?.message ?? props.error)}
        </pre>
      </details>
    </section>
  );
}

/** Catches render and data errors below it so one broken page doesn't take down the app. */
export function ErrorBoundary(props: { children: JSX.Element; compact?: boolean }) {
  return (
    <Errored
      fallback={(err, reset) => <ErrorScreen error={err()} reset={reset} compact={props.compact} />}
    >
      {props.children}
    </Errored>
  );
}
