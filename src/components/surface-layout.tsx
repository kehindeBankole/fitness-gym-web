import type { JSX } from '@solidjs/web';
import type { ParentProps } from 'solid-js';

type SurfaceLayoutProps = ParentProps<{ title: string; nav?: JSX.Element }>;

export function SurfaceLayout(props: SurfaceLayoutProps) {
  return (
    <div class="flex min-h-dvh flex-col">
      <header class="flex items-center justify-between border-b px-4 py-3">
        <span class="font-semibold">{props.title}</span>
        <nav class="flex gap-2">{props.nav}</nav>
      </header>
      <main class="flex-1 p-4">{props.children}</main>
    </div>
  );
}
