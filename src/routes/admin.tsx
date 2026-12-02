import { useLocation } from '@solidjs/router';
import { For, Show, type ParentProps } from 'solid-js';
import { ErrorBoundary } from '~/components/app/error-boundary';
import { RoleGuard } from '~/components/app/role-guard';
import { Icon, type IconName } from '~/components/icons';
import type { Role } from '~/lib/data/types';
import { GYM_NAME } from '~/lib/gym';
import { me } from '~/lib/session';
import { AccountCard, isActivePath } from '~/components/app/staff-nav';
import { cn } from '~/lib/utils';

type NavItem = { href: string; label: string; icon: IconName; roles: Role[] };

const nav: NavItem[] = [
  { href: '/admin', label: 'Overview', icon: 'layout', roles: ['admin'] },
  { href: '/admin/today', label: 'Today', icon: 'list', roles: ['staff', 'admin'] },
  {
    href: '/admin/check-in',
    label: 'Manual check-in',
    icon: 'userCheck',
    roles: ['staff', 'admin'],
  },
  { href: '/admin/walk-in', label: 'Walk-in', icon: 'userPlus', roles: ['staff', 'admin'] },
  { href: '/admin/members', label: 'Members', icon: 'users', roles: ['staff', 'admin'] },
  { href: '/admin/approvals', label: 'Approvals', icon: 'checkCircle', roles: ['admin'] },
  { href: '/admin/payments', label: 'Payments', icon: 'banknote', roles: ['staff', 'admin'] },
  { href: '/admin/plans', label: 'Plans', icon: 'tag', roles: ['admin'] },
  { href: '/admin/door-code', label: 'Door code', icon: 'qr', roles: ['admin'] },
  { href: '/admin/staff', label: 'Staff', icon: 'shield', roles: ['admin'] },
  { href: '/admin/announcements', label: 'Announcements', icon: 'megaphone', roles: ['admin'] },
];

function NavLinks() {
  const location = useLocation();
  const items = () => nav.filter((n) => n.roles.includes(me()?.user.role ?? 'member'));
  return (
    <ul class="grid gap-1">
      <For each={items()}>
        {(n) => (
          <li>
            <a
              href={n.href}
              aria-current={isActivePath(location.pathname, n.href) ? 'page' : undefined}
              class="flex h-11 items-center gap-3 rounded-[10px] px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground aria-[current=page]:bg-lime aria-[current=page]:text-primary"
            >
              <Icon name={n.icon} class="size-[18px]" />
              {n.label}
            </a>
          </li>
        )}
      </For>
    </ul>
  );
}

type Tab = { href: string; label: string; icon: IconName };
const adminTabs: Tab[] = [
  { href: '/admin', label: 'Overview', icon: 'layout' },
  { href: '/admin/members', label: 'Members', icon: 'users' },
  { href: '/admin/approvals', label: 'Approvals', icon: 'checkCircle' },
  { href: '/admin/more', label: 'More', icon: 'menu' },
];
const staffTabs: Tab[] = [
  { href: '/admin/today', label: 'Today', icon: 'list' },
  { href: '/admin/check-in', label: 'Check in', icon: 'userCheck' },
  { href: '/admin/walk-in', label: 'Walk-in', icon: 'userPlus' },
  { href: '/admin/more', label: 'More', icon: 'menu' },
];

function BottomBar() {
  const location = useLocation();
  const tabs = () => (me()?.user.role === 'admin' ? adminTabs : staffTabs);
  const active = (href: string) => {
    const path = location.pathname;
    const inBar = tabs().some((t) => t.href !== '/admin/more' && isActivePath(path, t.href));
    return href === '/admin/more' ? !inBar : isActivePath(path, href);
  };
  return (
    <nav
      aria-label="Dashboard"
      class="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul class="grid grid-cols-4">
        <For each={tabs()}>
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
  );
}

function Brand() {
  return (
    <a href="/admin" class="flex items-center gap-2">
      <span class="inline-flex size-8 items-center justify-center rounded-full bg-lime font-display text-base font-bold text-primary">
        FG
      </span>
      <span class="font-display text-lg font-bold tracking-wide uppercase">{GYM_NAME}</span>
    </a>
  );
}

export default function StaffLayout(props: ParentProps) {
  return (
    <RoleGuard roles={['staff', 'admin']}>
      <div class="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
        <aside class="sticky top-0 hidden h-dvh flex-col gap-6 border-r border-border bg-card px-4 py-6 lg:flex">
          <Brand />
          <nav aria-label="Dashboard" class="flex-1">
            <NavLinks />
          </nav>
          <AccountCard />
        </aside>

        <header class="sticky top-0 z-30 flex items-center border-b border-border bg-card/95 px-4 py-3 backdrop-blur lg:hidden">
          <Brand />
        </header>

        <main class="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:py-10">
          <Show when={me()}>
            <ErrorBoundary compact>{props.children}</ErrorBoundary>
          </Show>
        </main>
        <BottomBar />
      </div>
    </RoleGuard>
  );
}
