import type { ParentProps } from 'solid-js';
import { GYM_NAME } from '~/lib/gym';

export function AuthLayout(props: ParentProps<{ title: string; subtitle?: string }>) {
  return (
    <main class="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-10 pb-8">
      <div class="mb-8 flex items-center gap-2">
        <span class="inline-flex size-9 items-center justify-center rounded-full bg-lime font-display text-lg font-bold text-primary">
          FG
        </span>
        <span class="font-display text-xl font-bold tracking-wide uppercase">{GYM_NAME}</span>
      </div>
      <h1 class="font-display text-[40px] leading-none font-bold">{props.title}</h1>
      <p class="mt-2 mb-8 text-muted-foreground">{props.subtitle}</p>
      {props.children}
    </main>
  );
}
