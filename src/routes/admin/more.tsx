import { Title } from '@solidjs/meta';
import { For } from 'solid-js';
import { PageHeader } from '~/components/app/common';
import { Icon, type IconName } from '~/components/icons';
import type { Role } from '~/lib/data/types';
import { pageTitle } from '~/lib/gym';
import { me } from '~/lib/session';
import { AccountCard } from '~/components/app/staff-nav';

const items: { href: string; label: string; icon: IconName; roles: Role[] }[] = [
  { href: '/admin/members', label: 'Members', icon: 'users', roles: ['staff'] },
  { href: '/admin/today', label: 'Check-ins', icon: 'list', roles: ['admin'] },
  { href: '/admin/walk-in', label: 'Walk-in', icon: 'userPlus', roles: ['admin'] },
  { href: '/admin/payments', label: 'Payments', icon: 'banknote', roles: ['staff', 'admin'] },
  { href: '/admin/plans', label: 'Plans', icon: 'tag', roles: ['admin'] },
  { href: '/admin/announcements', label: 'Announcements', icon: 'megaphone', roles: ['admin'] },
  { href: '/admin/door-code', label: 'Door code', icon: 'qr', roles: ['admin'] },
  { href: '/admin/staff', label: 'Staff', icon: 'shield', roles: ['admin'] },
];

export default function More() {
  const shown = () => items.filter((i) => i.roles.includes(me()?.user.role ?? 'member'));
  return (
    <>
      <Title>{pageTitle('More')}</Title>
      <PageHeader title="More" />
      <ul class="divide-y divide-border overflow-hidden rounded-[20px] bg-card ring-1 ring-foreground/5">
        <For each={shown()}>
          {(i) => (
            <li>
              <a
                href={i.href}
                class="flex h-14 items-center gap-3 px-4 font-medium hover:bg-secondary/40"
              >
                <Icon name={i.icon} class="size-5 text-muted-foreground" />
                <span class="flex-1">{i.label}</span>
                <Icon name="chevronRight" class="size-5 text-muted-foreground" />
              </a>
            </li>
          )}
        </For>
      </ul>
      <h2 class="mt-6 mb-2 text-sm font-medium text-muted-foreground">Account</h2>
      <AccountCard />
    </>
  );
}
