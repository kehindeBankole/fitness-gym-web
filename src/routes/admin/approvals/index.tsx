import { Title } from '@solidjs/meta';
import { RoleGuard } from '~/components/app/role-guard';
import { useSearchParams } from '@solidjs/router';
import { createMemo, For, Loading, refresh, Show } from 'solid-js';
import { ApprovalReview } from '~/components/app/approval-review';
import { EmptyState, LoadingBlock, MemberAvatar, PageHeader } from '~/components/app/common';
import { Icon } from '~/components/icons';
import { listMembers, listPlans } from '~/lib/data';
import type { MemberListItem } from '~/lib/data/types';
import { formatDateTime } from '~/lib/format';
import { pageTitle } from '~/lib/gym';
import { cn } from '~/lib/utils';

function ApprovalsPage() {
  const [params] = useSearchParams<{ id: string }>();
  const pending = createMemo(() => listMembers('', 'pending', 1, 100));
  const plans = createMemo(() => listPlans());
  const selectedId = () =>
    (typeof params.id === 'string' && pending().items.some((m) => m.id === params.id)
      ? params.id
      : pending().items[0]?.id) ?? null;

  return (
    <>
      <Title>{pageTitle('Approvals')}</Title>
      <PageHeader
        title="Approvals"
        description="Check each plan request against what was agreed and paid at the desk, then approve or reject."
      />
      <Loading fallback={<LoadingBlock />}>
        <Show
          when={pending().items.length}
          fallback={
            <EmptyState
              title="Nothing waiting"
              body="Plan requests from members and walk-ins appear here."
            />
          }
        >
          <div class="grid gap-4 lg:grid-cols-[minmax(0,360px)_1fr] lg:items-start">
            <ul class="divide-y divide-border overflow-hidden rounded-[20px] bg-card ring-1 ring-foreground/5">
              <For each={pending().items}>
                {(m) => (
                  <li>
                    <a href={`/admin/approvals/${m.id}`} class="lg:hidden">
                      <Row member={m} />
                    </a>
                    <a
                      href={`/admin/approvals?id=${m.id}`}
                      aria-current={selectedId() === m.id ? 'true' : undefined}
                      class="hidden aria-[current=true]:bg-lime/40 lg:block"
                    >
                      <Row member={m} />
                    </a>
                  </li>
                )}
              </For>
            </ul>
            <div class="hidden lg:block">
              <Show when={selectedId()} keyed>
                {(id) => (
                  <ApprovalReview memberId={id} plans={plans()} onDone={() => refresh(pending)} />
                )}
              </Show>
            </div>
          </div>
        </Show>
      </Loading>
    </>
  );
}

function Row(props: { member: MemberListItem }) {
  return (
    <span class={cn('flex items-center gap-3 px-4 py-3 hover:bg-secondary/40')}>
      <MemberAvatar
        firstName={props.member.firstName}
        lastName={props.member.lastName}
        photoUrl={props.member.photoUrl}
      />
      <span class="min-w-0 flex-1">
        <span
          class="block truncate font-medium"
          title={`${props.member.firstName} ${props.member.lastName}`}
        >
          {props.member.firstName} {props.member.lastName}
        </span>
        <span class="block truncate text-sm text-muted-foreground">
          {props.member.membership?.planName} ·{' '}
          {formatDateTime(props.member.membership?.requestedAt ?? '')}
        </span>
      </span>
      <Icon name="chevronRight" class="size-5 text-muted-foreground lg:hidden" />
    </span>
  );
}

export default function Approvals() {
  return (
    <RoleGuard roles={['admin']}>
      <ApprovalsPage />
    </RoleGuard>
  );
}
