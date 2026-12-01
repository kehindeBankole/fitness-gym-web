import { Title } from '@solidjs/meta';
import type { JSX } from '@solidjs/web';
import { createMemo, Loading, Match, Show, Switch } from 'solid-js';
import { accentButton, bigButton, LoadingBlock, Panel, StatusBadge } from '~/components/app/common';
import { Icon, type IconName } from '~/components/icons';
import { Button } from '~/components/ui/button';
import { myCheckIns } from '~/lib/data';
import type { Membership } from '~/lib/data/types';
import { formatDate, formatDuration } from '~/lib/format';
import { pageTitle } from '~/lib/gym';
import { me } from '~/lib/session';
import { cn } from '~/lib/utils';

export default function MemberHome() {
  const member = () => me()?.member ?? null;
  const status = () => member()?.status ?? 'no_plan';
  const ms = () => member()?.currentMembership ?? null;
  return (
    <>
      <Title>{pageTitle('Home')}</Title>
      <div class="mt-2 mb-5 flex items-center justify-between gap-3">
        <h1 class="font-display text-[40px] leading-none font-bold">Hi, {member()?.firstName}</h1>
        <StatusBadge status={status()} />
      </div>
      <Switch>
        <Match when={status() === 'no_plan'}>
          <StateCard
            icon="tag"
            tone="neutral"
            title="Choose your plan"
            body="Pick the plan you paid for at the gym. You can check in once the gym approves it."
            action={
              <Button as="a" href="/app/plan" class={accentButton}>
                <Icon name="list" class="size-6" />
                Choose your plan
              </Button>
            }
          />
        </Match>
        <Match when={status() === 'pending' && ms()}>
          {(m) => (
            <StateCard
              icon="clock"
              tone="warning"
              title="Waiting for the gym to approve"
              body="We'll email you when you can check in."
              action={
                <Button as="a" href="/app/plan" variant="outline" class={bigButton}>
                  Change plan
                </Button>
              }
            >
              <PlanLine ms={m()} />
            </StateCard>
          )}
        </Match>
        <Match when={status() === 'rejected' && ms()}>
          {(m) => (
            <StateCard
              icon="xCircle"
              tone="danger"
              title="Not approved"
              body="The gym didn't approve your plan."
              action={
                <Button as="a" href="/app/plan" class={bigButton}>
                  Choose a plan again
                </Button>
              }
            >
              <Show when={m().rejectedReason}>
                <p class="rounded-input bg-secondary p-3 text-sm">“{m().rejectedReason}”</p>
              </Show>
            </StateCard>
          )}
        </Match>
        <Match when={status() === 'frozen' && ms()}>
          {(m) => (
            <StateCard
              icon="pause"
              tone="neutral"
              title={`Paused until ${formatDate(m().frozenUntil)}`}
              body="Ask the front desk to resume it."
            >
              <PlanLine ms={m()} />
            </StateCard>
          )}
        </Match>
        <Match when={status() === 'expired' && ms()}>
          {(m) => (
            <StateCard
              icon="xCircle"
              tone="danger"
              title={`Ended on ${formatDate(m().endsAt)}`}
              body="Renew at the front desk."
            >
              <PlanLine ms={m()} />
            </StateCard>
          )}
        </Match>
        <Match when={status() === 'cancelled'}>
          <StateCard
            icon="xCircle"
            tone="danger"
            title="Cancelled"
            body="Talk to the front desk to rejoin."
          />
        </Match>
        <Match when={status() === 'active' && ms()}>{(m) => <ActiveHome ms={m()} />}</Match>
      </Switch>
    </>
  );
}

const toneIcon = {
  neutral: 'bg-neutral/12 text-neutral',
  warning: 'bg-warning/20 text-on-warning',
  danger: 'bg-danger/12 text-danger',
} as const;

function StateCard(props: {
  icon: IconName;
  tone: keyof typeof toneIcon;
  title: string;
  body: string;
  action?: JSX.Element;
  children?: JSX.Element;
}) {
  return (
    <Panel>
      <span
        class={cn(
          'inline-flex size-12 items-center justify-center rounded-full',
          toneIcon[props.tone],
        )}
      >
        <Icon name={props.icon} class="size-6" />
      </span>
      <h2 class="mt-4 text-2xl font-semibold">{props.title}</h2>
      <p class="mt-1 text-muted-foreground">{props.body}</p>
      <Show when={props.children}>
        <div class="mt-4 grid gap-3">{props.children}</div>
      </Show>
      <Show when={props.action}>
        <div class="mt-5 grid">{props.action}</div>
      </Show>
    </Panel>
  );
}

function PlanLine(props: { ms: Membership }) {
  return (
    <div class="rounded-input bg-muted p-3 text-sm">
      <span class="text-muted-foreground">Plan </span>
      <b>{props.ms.planName}</b>
      <Show when={props.ms.durationValue && props.ms.durationUnit}>
        <span class="text-muted-foreground">
          {' '}
          ·{' '}
          {formatDuration({
            durationValue: props.ms.durationValue!,
            durationUnit: props.ms.durationUnit!,
          })}
        </span>
      </Show>
    </div>
  );
}

function ActiveHome(props: { ms: Membership }) {
  const visits = createMemo(() => myCheckIns());
  return (
    <div class="grid gap-4">
      <Panel>
        <p class="text-sm text-muted-foreground">Membership</p>
        <p class="mt-1 text-xl font-semibold">{props.ms.planName}</p>
        <p class="mt-3 text-sm">
          Valid until <b>{formatDate(props.ms.endsAt)}</b>
        </p>
      </Panel>
      <Button as="a" href="/app/check-in" class={accentButton}>
        <Icon name="scan" class="size-6" />
        Check in
      </Button>
      <Loading fallback={<LoadingBlock />}>
        <Panel>
          <p class="text-sm text-muted-foreground">Visits this month</p>
          <p class="mt-1 font-display text-5xl font-bold tabular-nums">
            {visits().stats.visitsThisMonth}
          </p>
          <p class="mt-1 text-sm text-muted-foreground">
            {visits().stats.totalVisits} visits in total
          </p>
        </Panel>
      </Loading>
    </div>
  );
}
