import type { JSX } from '@solidjs/web';
import { Show } from 'solid-js';
import { bigButton } from '~/components/app/common';
import { Icon, type IconName } from '~/components/icons';
import { Button } from '~/components/ui/button';
import type { CheckInReason } from '~/lib/check-in/types';
import { formatDate } from '~/lib/format';
import { cn } from '~/lib/utils';

type Tone = 'danger' | 'warning' | 'neutral' | 'info';

const toneClass: Record<Tone, string> = {
  danger: 'bg-danger text-white',
  warning: 'bg-warning text-on-warning',
  neutral: 'bg-neutral text-white',
  info: 'bg-info text-white',
};

export function StatusScreen(props: {
  tone: Tone;
  icon: IconName;
  headline: string;
  message: JSX.Element;
  primary?: { label: string; onClick: () => unknown; disabled?: boolean };
  secondary?: { label: string; onClick: () => void };
  children?: JSX.Element;
}) {
  return (
    <section
      class="flex min-h-[70dvh] animate-result-in flex-col motion-reduce:animate-none"
      aria-live="polite"
    >
      <div class="flex flex-1 flex-col items-center justify-center text-center">
        <span
          class={cn(
            'inline-flex size-20 items-center justify-center rounded-full',
            toneClass[props.tone],
          )}
        >
          <Icon name={props.icon} class="size-10" stroke-width={2.25} />
        </span>
        <h1 class="mt-6 font-display text-[40px] leading-none font-bold">{props.headline}</h1>
        <p class="mt-3 max-w-xs text-base text-muted-foreground">{props.message}</p>
        {props.children}
      </div>
      <div class="grid gap-3 pt-6">
        <Show when={props.primary}>
          {(p) => (
            <Button
              class={cn(bigButton, 'sm:w-full')}
              disabled={p().disabled}
              onClick={() => p().onClick()}
            >
              {p().label}
            </Button>
          )}
        </Show>
        <Show when={props.secondary}>
          {(s) => (
            <Button
              variant="outline"
              class={cn(bigButton, 'sm:w-full')}
              onClick={() => s().onClick()}
            >
              {s().label}
            </Button>
          )}
        </Show>
      </div>
    </section>
  );
}

type Refusal = {
  tone: Tone;
  icon: IconName;
  headline: string;
  message: (ctx: RefusalContext) => string;
  action?: 'scan' | 'retry' | 'plan';
};

export type RefusalContext = { endsAt: string | null; frozenUntil: string | null; radiusM: number };

export const refusals: Record<NonNullable<CheckInReason>, Refusal> = {
  membership_expired: {
    tone: 'danger',
    icon: 'xCircle',
    headline: 'Membership expired',
    message: (c) => `It ended on ${formatDate(c.endsAt)}. Renew at the front desk.`,
  },
  membership_cancelled: {
    tone: 'danger',
    icon: 'xCircle',
    headline: 'Membership cancelled',
    message: () => 'Talk to the front desk to rejoin.',
  },
  membership_rejected: {
    tone: 'danger',
    icon: 'xCircle',
    headline: 'Plan not approved',
    message: () => "The gym didn't approve your plan. Open Home to see why and choose again.",
    action: 'plan',
  },
  no_membership: {
    tone: 'neutral',
    icon: 'tag',
    headline: 'Choose your plan first',
    message: () =>
      'Pick the plan you paid for in the app. You can check in once the gym approves it.',
    action: 'plan',
  },
  membership_pending: {
    tone: 'warning',
    icon: 'clock',
    headline: 'Not approved yet',
    message: () => "The gym is checking your plan. You can check in once it's approved.",
  },
  invalid_code: {
    tone: 'warning',
    icon: 'alert',
    headline: 'Code not recognised',
    message: () =>
      'Scan the code at the gym entrance. Old codes stop working when we print a new one.',
    action: 'scan',
  },
  membership_frozen: {
    tone: 'neutral',
    icon: 'pause',
    headline: 'Membership paused',
    message: (c) =>
      `It's paused until ${formatDate(c.frozenUntil)}. Ask the front desk to resume it.`,
  },
  too_far: {
    tone: 'neutral',
    icon: 'mapPin',
    headline: "You're not at the gym",
    message: (c) => `Check-in works within ${c.radiusM} m of the entrance.`,
    action: 'retry',
  },
  location_unreliable: {
    tone: 'neutral',
    icon: 'locate',
    headline: "Can't confirm your location",
    message: () => 'Move closer to the entrance or step outside, then try again.',
    action: 'retry',
  },
};
