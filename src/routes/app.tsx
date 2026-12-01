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
      return path.startsWith('/app/profile') || path.startsWith('/app/password');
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
          <main class="flex-1 px-4 pt-2 pb-[calc(120px+env(safe-area-inset-bottom))]">
            <ErrorBoundary compact>{props.children}</ErrorBoundary>
          </main>
          <nav
            aria-label="Main"
            class="fixed inset-x-0 bottom-[calc(28px+env(safe-area-inset-bottom))] z-40 flex justify-center px-4"
          >
            <ul class="flex h-16 w-[343px] max-w-full items-center justify-between rounded-full bg-primary p-2 shadow-[0_8px_24px_-8px_rgb(17_24_39/0.45)]">
              <For each={tabs}>
                {(t) => (
                  <li class="flex flex-1 justify-center">
                    <a
                      href={t.href}
                      aria-label={t.label}
                      aria-current={active(t.href) ? 'page' : undefined}
                      class={cn(
                        'inline-flex h-12 items-center justify-center gap-2 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime',
                        active(t.href)
                          ? 'bg-lime px-4 text-primary'
                          : 'w-12 text-white/72 hover:text-white',
                      )}
                    >
                      <Icon name={t.icon} class="size-5 shrink-0" />
                      <Show when={active(t.href)}>
                        <span class="text-sm font-semibold">{t.label}</span>
                      </Show>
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
