import { useLocation } from '@solidjs/router';
import { For, Show, type ParentProps } from 'solid-js';
import { ErrorBoundary } from '~/components/app/error-boundary';
import { RoleGuard } from '~/components/app/role-guard';
import { Icon, type IconName } from '~/components/icons';
import { GYM_NAME } from '~/lib/gym';
import { cn } from '~/lib/utils';

const tabs: { href: string; label: string; icon: IconName }[] = [
  { href: '/app', label: 'Home', icon: 'home' },
  { href: '/app/announcements', label: 'News', icon: 'megaphone' },
  { href: '/app/profile', label: 'Profile', icon: 'user' },
];

export default function MemberLayout(props: ParentProps) {
  const location = useLocation();
  const active = (href: string) => {
    const path = location.pathname;
    if (href === '/app') return path === '/app' || path === '/app/' || path.startsWith('/app/plan');
    if (href === '/app/profile')
      return ['/app/profile', '/app/password', '/app/payments'].some((p) => path.startsWith(p));
    return path.startsWith(href);
  };
  const fullScreen = () => location.pathname.startsWith('/app/check-in');

  return (
    <RoleGuard roles={['member']}>
      <Show when={!fullScreen()} fallback={props.children}>
        <div class="mx-auto flex min-h-dvh max-w-lg flex-col">
          <header class="flex items-center gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
            <span class="inline-flex size-8 items-center justify-center rounded-full bg-lime font-display text-base font-bold text-primary">
              FG
            </span>
            <span class="font-display text-lg font-bold tracking-wide uppercase">{GYM_NAME}</span>
          </header>
          <main class="flex-1 px-4 pt-2 pb-[calc(84px+env(safe-area-inset-bottom))]">
            <ErrorBoundary compact>{props.children}</ErrorBoundary>
          </main>
          <nav
            aria-label="Main"
            class="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)]"
          >
            <ul class="mx-auto grid max-w-lg grid-cols-3">
              <For each={tabs}>
                {(t) => (
                  <li>
                    <a
                      href={t.href}
                      aria-current={active(t.href) ? 'page' : undefined}
                      class="flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground aria-[current=page]:text-foreground"
                    >
                      <span
                        class={cn(
                          'inline-flex h-7 w-12 items-center justify-center rounded-full transition-colors',
                          active(t.href) && 'bg-lime text-primary',
                        )}
                      >
                        <Icon name={t.icon} class="size-5" />
                      </span>
                      {t.label}
                    </a>
                  </li>
                )}
              </For>
            </ul>
          </nav>
        </div>
      </Show>
    </RoleGuard>
  );
}
