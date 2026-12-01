import { useLocation, useNavigate } from '@solidjs/router';
import { createSignal, For, Show, type ParentProps } from 'solid-js';
import { RoleGuard } from '~/components/app/role-guard';
import { Icon, type IconName } from '~/components/icons';
import { Button } from '~/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '~/components/ui/dialog';
import { logout } from '~/lib/data';
import type { Role } from '~/lib/data/types';
import { GYM_NAME } from '~/lib/gym';
import { me, signedOut } from '~/lib/session';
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
  { href: '/admin/plans', label: 'Plans', icon: 'tag', roles: ['admin'] },
  { href: '/admin/door-code', label: 'Door code', icon: 'qr', roles: ['admin'] },
  { href: '/admin/announcements', label: 'Announcements', icon: 'megaphone', roles: ['admin'] },
];

function NavLinks(props: { onNavigate?: () => void }) {
  const location = useLocation();
  const items = () => nav.filter((n) => n.roles.includes(me()?.user.role ?? 'member'));
  const isActive = (href: string) =>
    href === '/admin'
      ? location.pathname === '/admin' || location.pathname === '/admin/'
      : location.pathname.startsWith(href);
  return (
    <ul class="grid gap-1">
      <For each={items()}>
        {(n) => (
          <li>
            <a
              href={n.href}
              onClick={() => props.onNavigate?.()}
              aria-current={isActive(n.href) ? 'page' : undefined}
              class="flex h-11 items-center gap-3 rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground aria-[current=page]:bg-lime aria-[current=page]:text-primary"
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
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = createSignal(false);
  async function signOut() {
    await logout();
    signedOut();
    navigate('/login', { replace: true });
  }
  const UserBlock = () => (
    <div class="flex items-center justify-between gap-2 border-t border-border pt-4">
      <div class="min-w-0">
        <p class="truncate text-sm font-semibold">{me()?.user.email}</p>
        <p class="text-xs text-muted-foreground capitalize">{me()?.user.role}</p>
      </div>
      <Button variant="ghost" size="icon-lg" aria-label="Log out" onClick={() => void signOut()}>
        <Icon name="logOut" />
      </Button>
    </div>
  );

  return (
    <RoleGuard roles={['staff', 'admin']}>
      <div class="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
        <aside class="sticky top-0 hidden h-dvh flex-col gap-6 border-r border-border bg-card px-4 py-6 lg:flex">
          <Brand />
          <nav aria-label="Dashboard" class="flex-1">
            <NavLinks />
          </nav>
          <UserBlock />
        </aside>

        <header class="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-card/95 px-4 py-3 backdrop-blur lg:hidden">
          <Brand />
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label="Open menu"
            onClick={() => setMenuOpen(true)}
          >
            <Icon name="menu" class="size-6" />
          </Button>
        </header>
        <Dialog open={menuOpen()} onOpenChange={setMenuOpen}>
          <DialogContent class="top-0 left-auto right-0 h-dvh max-w-[300px] translate-x-0 translate-y-0 content-start rounded-none rounded-l-[24px] p-5 sm:max-w-[300px]">
            <DialogTitle class="sr-only">Menu</DialogTitle>
            <Brand />
            <nav aria-label="Dashboard" class="mt-4">
              <NavLinks onNavigate={() => setMenuOpen(false)} />
            </nav>
            <div class="mt-auto">
              <UserBlock />
            </div>
          </DialogContent>
        </Dialog>

        <main class={cn('mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10')}>
          <Show when={me()}>{props.children}</Show>
        </main>
      </div>
    </RoleGuard>
  );
}
