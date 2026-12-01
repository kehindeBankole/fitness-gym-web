import { createSignal, onSettled, Show } from 'solid-js';
import { Icon } from '~/components/icons';
import type { CheckInResponse } from '~/lib/check-in/types';
import { formatDate, formatTime } from '~/lib/format';
import { GYM_NAME } from '~/lib/gym';
import { cn } from '~/lib/utils';

type LivePassProps = {
  data: CheckInResponse;
  memberNo: string | null;
  planName: string | null;
};

export function LivePass(props: LivePassProps) {
  const [now, setNow] = createSignal(new Date());
  onSettled(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    if (props.data.result === 'granted') navigator.vibrate?.(80);
    return () => clearInterval(t);
  });

  const granted = () => props.data.result === 'granted';
  const tone = () => (granted() ? 'bg-success' : 'bg-info');
  const ring = () => (granted() ? 'border-success' : 'border-info');
  const m = () => props.data.member;

  return (
    <div class="flex flex-col items-center">
      <article
        class="relative w-full max-w-sm animate-result-in overflow-hidden rounded-[28px] bg-card shadow-[0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-12px_rgb(0_0_0/0.15)] motion-reduce:animate-none"
        aria-labelledby="pass-headline"
      >
        <header class={cn('flex items-center gap-3 px-5 py-4 text-white', tone())}>
          <Icon name={granted() ? 'checkCircle' : 'repeat'} class="size-7" stroke-width={2.5} />
          <h1 id="pass-headline" class="font-display text-[28px] leading-none font-bold">
            {granted() ? `Welcome, ${m()?.firstName ?? ''}` : 'Already checked in'}
          </h1>
        </header>

        <div class="grid justify-items-center gap-4 px-5 pt-6 pb-7 text-center">
          <div class={cn('relative size-32', granted() ? 'text-success' : 'text-info')}>
            <span
              aria-hidden="true"
              class={cn(
                'absolute inset-0 animate-ring-pulse rounded-full border-4 motion-reduce:hidden',
                ring(),
              )}
            />
            <span
              class={cn(
                'relative block size-32 overflow-hidden rounded-full border-4 bg-secondary',
                ring(),
              )}
            >
              <Show
                when={m()?.photoUrl}
                fallback={
                  <span class="flex size-full items-center justify-center font-display text-4xl font-bold text-muted-foreground">
                    {(m()?.firstName[0] ?? '') + (m()?.lastName[0] ?? '')}
                  </span>
                }
              >
                {(url) => <img src={url()} alt="" class="size-full object-cover" />}
              </Show>
            </span>
          </div>

          <p class="font-display text-[44px] leading-[0.95] font-bold text-foreground [overflow-wrap:anywhere]">
            {m()?.firstName} {m()?.lastName}
          </p>

          <Show when={!granted() && props.data.previousCheckInAt}>
            {(at) => (
              <p class="text-sm text-muted-foreground">
                You checked in at <b class="text-foreground">{formatTime(at())}</b>. This visit
                isn't counted twice.
              </p>
            )}
          </Show>

          <dl class="grid w-full grid-cols-2 gap-x-4 gap-y-3 rounded-input bg-muted p-4 text-left text-sm">
            <div>
              <dt class="text-muted-foreground">Member no.</dt>
              <dd class="font-semibold tabular-nums">{props.memberNo ?? '—'}</dd>
            </div>
            <div>
              <dt class="text-muted-foreground">Plan</dt>
              <dd class="font-semibold">{props.planName ?? '—'}</dd>
            </div>
            <div>
              <dt class="text-muted-foreground">Valid until</dt>
              <dd class="font-semibold">{formatDate(m()?.membershipEndsAt)}</dd>
            </div>
            <div>
              <dt class="text-muted-foreground">Gym</dt>
              <dd class="font-semibold">{GYM_NAME}</dd>
            </div>
          </dl>
        </div>

        <div aria-hidden="true" class="absolute inset-x-0 bottom-0 h-1.5 overflow-hidden">
          <span
            class={cn(
              'block h-full w-1/4 animate-live-sweep rounded-full will-change-transform motion-reduce:hidden',
              tone(),
            )}
          />
        </div>
      </article>

      <div class="mt-6 grid justify-items-center gap-1" aria-live="off">
        <p class="flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-danger uppercase">
          <span class="size-2.5 animate-live-dot rounded-full bg-danger motion-reduce:animate-none" />
          Live
        </p>
        <p class="font-display text-[56px] leading-none font-bold tabular-nums">
          {now().toLocaleTimeString('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })}
        </p>
        <p class="text-sm text-muted-foreground">
          {now().toLocaleDateString('en-GB', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </p>
      </div>
    </div>
  );
}
