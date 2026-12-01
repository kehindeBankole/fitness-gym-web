import { Title } from '@solidjs/meta';
import { useNavigate } from '@solidjs/router';
import { createEffect, createMemo, For, Loading, Show } from 'solid-js';
import { CheckInRowItem } from '~/components/app/check-in-row';
import { EmptyState, LoadingBlock, MemberAvatar, PageHeader, Panel } from '~/components/app/common';
import { SetLocationBanner } from '~/components/app/set-location-banner';
import { getGym, listCheckIns, listMembers, statusCounts } from '~/lib/data';
import { formatDate } from '~/lib/format';
import { pageTitle } from '~/lib/gym';
import { me } from '~/lib/session';

export default function Overview() {
  const navigate = useNavigate();
  createEffect(
    () => me()?.user.role,
    (role) => {
      if (role === 'staff') navigate('/admin/today', { replace: true });
    },
  );
  const today = createMemo(() => listCheckIns({ date: 'today' }));
  const counts = createMemo(() => statusCounts());
  const expiring = createMemo(() => listMembers('', 'expiring', 1, 5));
  const gym = createMemo(() => getGym());
  const granted = () => today().items.filter((c) => c.result === 'granted').length;
  const refused = () =>
    today().items.filter((c) => c.result === 'denied' || c.result === 'invalid').length;

  return (
    <>
      <Title>{pageTitle('Overview')}</Title>
      <PageHeader
        title="Overview"
        description={new Date().toLocaleDateString('en-GB', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        })}
      />
      <Loading fallback={<LoadingBlock />}>
        <Show when={!gym().checkInReady}>
          <SetLocationBanner href="/admin/door-code#location" />
        </Show>
        <div class="grid gap-4 sm:grid-cols-3">
          <Stat
            label="Check-ins today"
            value={granted()}
            sub={`${refused()} refused`}
            href="/admin/today"
          />
          <Stat
            label="Waiting for approval"
            value={counts().pending}
            sub="Plan requests"
            href="/admin/approvals"
            highlight={counts().pending > 0}
          />
          <Stat
            label="Ending in 7 days"
            value={counts().expiring}
            sub="Active memberships"
            href="/admin/members?status=expiring"
          />
        </div>
        <div class="mt-4 grid gap-4 lg:grid-cols-2">
          <Panel
            title="Latest check-ins"
            actions={
              <a href="/admin/today" class="text-sm font-medium underline-offset-4 hover:underline">
                See all
              </a>
            }
          >
            <Show
              when={today().items.length}
              fallback={<EmptyState title="No check-ins yet today" />}
            >
              <ul class="divide-y divide-border">
                <For each={today().items.slice(0, 6)}>{(row) => <CheckInRowItem row={row} />}</For>
              </ul>
            </Show>
          </Panel>
          <Panel
            title="Ending soon"
            actions={
              <a
                href="/admin/members?status=expiring"
                class="text-sm font-medium underline-offset-4 hover:underline"
              >
                See all
              </a>
            }
          >
            <Show
              when={expiring().items.length}
              fallback={<EmptyState title="Nothing ends this week" />}
            >
              <ul class="divide-y divide-border">
                <For each={expiring().items}>
                  {(m) => (
                    <li class="flex items-center gap-3 py-3">
                      <MemberAvatar
                        firstName={m.firstName}
                        lastName={m.lastName}
                        photoUrl={m.photoUrl}
                      />
                      <a
                        href={`/admin/members/${m.id}`}
                        class="min-w-0 flex-1 truncate font-medium hover:underline"
                      >
                        {m.firstName} {m.lastName}
                      </a>
                      <span class="text-sm text-muted-foreground">
                        {formatDate(m.membership?.endsAt)}
                      </span>
                    </li>
                  )}
                </For>
              </ul>
            </Show>
          </Panel>
        </div>
      </Loading>
    </>
  );
}

function Stat(props: {
  label: string;
  value: number;
  sub: string;
  href: string;
  highlight?: boolean;
}) {
  return (
    <a
      href={props.href}
      class={[
        'block rounded-[20px] p-5 ring-1 ring-foreground/5 transition-colors',
        props.highlight ? 'bg-lime text-primary' : 'bg-card hover:bg-secondary/40',
      ]}
    >
      <p class="text-sm font-medium opacity-80">{props.label}</p>
      <p class="mt-2 font-display text-5xl font-bold tabular-nums">{props.value}</p>
      <p class="mt-1 text-sm opacity-70">{props.sub}</p>
    </a>
  );
}
