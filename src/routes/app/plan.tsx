import { Title } from '@solidjs/meta';
import { useNavigate } from '@solidjs/router';
import { createMemo, createSignal, For, Loading, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import { bigButton, EmptyState, LoadingBlock } from '~/components/app/common';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import { listPlans, requestMembership } from '~/lib/data';
import { errorMessage, formatDuration, formatMoney } from '~/lib/format';
import { pageTitle } from '~/lib/gym';
import { loadMe, me } from '~/lib/session';

export default function ChoosePlan() {
  const navigate = useNavigate();
  const plans = createMemo(() => listPlans());
  const current = () =>
    me()?.member?.status === 'pending' ? (me()?.member?.currentMembership?.planId ?? null) : null;
  const [picked, setPicked] = createSignal<string | null>(() => current());
  const [busy, setBusy] = createSignal(false);

  async function submit() {
    const id = picked();
    if (!id) return;
    setBusy(true);
    try {
      await requestMembership(id);
      await loadMe();
      toast.success('Sent to the gym');
      navigate('/app', { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Title>{pageTitle('Choose your plan')}</Title>
      <a href="/app" class="mb-2 inline-flex h-11 items-center gap-1 text-sm font-medium">
        <Icon name="chevronLeft" class="size-4" /> Home
      </a>
      <h1 class="font-display text-[40px] leading-none font-bold">Choose your plan</h1>
      <p class="mt-2 mb-5 text-muted-foreground">
        Pick the plan you paid for at the gym. The gym checks it before you can check in.
      </p>
      <Loading fallback={<LoadingBlock label="Loading plans" />}>
        <Show
          when={plans().length}
          fallback={<EmptyState title="No plans yet" body="Ask the front desk." />}
        >
          <div class="grid gap-2" role="radiogroup" aria-label="Plan">
            <For each={plans()}>
              {(p) => (
                <label class="flex cursor-pointer items-start gap-3 rounded-[20px] bg-card p-4 ring-1 ring-border transition-shadow has-[:checked]:ring-2 has-[:checked]:ring-primary">
                  <input
                    type="radio"
                    name="plan"
                    value={p.id}
                    checked={picked() === p.id}
                    class="mt-1 size-5 accent-primary"
                    onChange={() => setPicked(p.id)}
                  />
                  <span class="grid flex-1 gap-0.5">
                    <span class="flex items-baseline justify-between gap-2">
                      <span class="font-semibold">{p.name}</span>
                      <span class="text-sm font-semibold tabular-nums">
                        {formatMoney(p.priceMinor, p.currency)}
                      </span>
                    </span>
                    <span class="text-sm text-muted-foreground">
                      {formatDuration(p)}
                      {p.visitLimit ? ` · ${p.visitLimit} visits` : ''}
                    </span>
                    <Show when={p.description}>
                      <span class="text-sm text-muted-foreground">{p.description}</span>
                    </Show>
                  </span>
                </label>
              )}
            </For>
          </div>
          <Button
            class={bigButton + ' mt-6 sm:w-full'}
            disabled={!picked() || busy()}
            onClick={() => void submit()}
          >
            {busy() ? 'Sending…' : 'Send to the gym'}
          </Button>
        </Show>
      </Loading>
    </>
  );
}
