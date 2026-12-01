import type { JSX } from '@solidjs/web';
import { Errored } from 'solid-js';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';

const RELOAD_KEY = 'gym.reloadedForStaleBuild';

/** A newer deploy replaced the code files this tab was loaded with. */
export const isStaleBuild = (err: unknown) =>
  /dynamically imported module|Importing a module script failed|error loading dynamically imported/i.test(
    String((err as { message?: unknown })?.message ?? err),
  );

/** Reload once (per tab) to pick up the new deploy. Returns true when a reload started. */
export function reloadForStaleBuild() {
  try {
    if (sessionStorage.getItem(RELOAD_KEY)) return false;
    sessionStorage.setItem(RELOAD_KEY, '1');
  } catch {
    return false;
  }
  location.reload();
  return true;
}

export function ErrorScreen(props: { error: unknown; reset: () => void; compact?: boolean }) {
  if (isStaleBuild(props.error)) reloadForStaleBuild();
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
      fallback={(err, reset) => <ErrorScreen error={err} reset={reset} compact={props.compact} />}
    >
      {props.children}
    </Errored>
  );
}
