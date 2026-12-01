import { Show, type ParentProps } from 'solid-js';
import { BackButton } from './common';
import { GYM_NAME } from '~/lib/gym';

export function AuthLayout(
  props: ParentProps<{ title: string; subtitle?: string; back?: { href: string; label: string } }>,
) {
  return (
    <main class="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-10 pb-8">
      <div class="mb-8 flex items-center gap-2">
        <span class="inline-flex size-9 items-center justify-center rounded-full bg-lime font-display text-lg font-bold text-primary">
          FG
        </span>
        <span class="font-display text-xl font-bold tracking-wide uppercase">{GYM_NAME}</span>
      </div>
      <div class="flex items-center gap-3">
        <Show when={props.back}>{(b) => <BackButton href={b().href} label={b().label} />}</Show>
        <h1 class="font-display text-[40px] leading-none font-bold">{props.title}</h1>
      </div>
      <p class="mt-2 mb-8 text-muted-foreground">{props.subtitle}</p>
      {props.children}
    </main>
  );
}
