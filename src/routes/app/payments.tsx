import { Title } from '@solidjs/meta';
import { createMemo, Errored, For, Loading, refresh, Show } from 'solid-js';
import { BackButton } from '~/components/app/common';
import { methodLabel } from '~/components/app/payments';
import { Icon, type IconName } from '~/components/icons';
import { Button } from '~/components/ui/button';
import { listMyPayments } from '~/lib/data';
import type { MyPayment, PaymentMethod } from '~/lib/data/types';
import { formatDate, formatMoney } from '~/lib/format';
import { pageTitle } from '~/lib/gym';
import { cn } from '~/lib/utils';

const methodIcon: Record<PaymentMethod, IconName> = {
  cash: 'banknote',
  transfer: 'arrowLeftRight',
  pos: 'creditCard',
};

function byYear(items: MyPayment[]) {
  const groups: { year: string; items: MyPayment[] }[] = [];
  for (const p of [...items].sort((a, b) => b.paidOn.localeCompare(a.paidOn))) {
    const year = p.paidOn.slice(0, 4);
    const last = groups.at(-1);
    if (last?.year === year) last.items.push(p);
    else groups.push({ year, items: [p] });
  }
  return groups;
}

function PaymentRow(props: { payment: MyPayment }) {
  const p = () => props.payment;
  return (
    <li class="grid gap-1 px-5 py-4">
      <div class="flex items-baseline justify-between gap-3">
        <span class="min-w-0 truncate font-semibold">{p().planName}</span>
        <span
          class={cn(
            'shrink-0 font-semibold tabular-nums',
            p().voided && 'text-muted-foreground line-through',
          )}
        >
          {formatMoney(p().amountMinor, p().currency)}
        </span>
      </div>
      <p class="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        <Icon name={methodIcon[p().method]} class="size-4" />
        {formatDate(p().paidOn)} · {methodLabel(p().method)}
        <Show when={p().voided}>
          <span class="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-foreground">
            Not counted
          </span>
        </Show>
      </p>
      <Show
        when={p().voided}
        fallback={
          <Show when={p().reference}>
            <p class="text-xs text-muted-foreground">Ref {p().reference}</p>
          </Show>
        }
      >
        <p class="text-xs text-muted-foreground">
          The gym removed this payment. Ask the front desk if you have questions.
        </p>
      </Show>
    </li>
  );
}

function Skeleton() {
  return (
    <div class="overflow-hidden rounded-[20px] bg-card ring-1 ring-foreground/5" aria-busy="true">
      <span class="sr-only">Loading your payments</span>
      <For each={[0, 1, 2]}>
        {() => (
          <div class="grid gap-2 border-b border-border px-5 py-4 last:border-0">
            <div class="h-4 w-2/3 animate-pulse rounded-full bg-secondary motion-reduce:animate-none" />
            <div class="h-3 w-1/2 animate-pulse rounded-full bg-secondary motion-reduce:animate-none" />
          </div>
        )}
      </For>
    </div>
  );
}

export default function MyPayments() {
  const items = createMemo(() => listMyPayments());
  return (
    <>
      <Title>{pageTitle('Payments')}</Title>
      <div class="mt-2 mb-5 flex items-center gap-3">
        <BackButton href="/app/profile" label="Profile" />
        <h1 class="font-display text-[40px] leading-none font-bold">Payments</h1>
      </div>
      <Errored
        fallback={(_err, reset) => (
          <div role="alert" class="rounded-[20px] bg-card p-6 text-center ring-1 ring-foreground/5">
            <p class="font-medium">Couldn't load your payments.</p>
            <Button
              variant="outline"
              class="mt-4 h-11 rounded-full px-5"
              onClick={() => {
                refresh(items);
                reset();
              }}
            >
              Try again
            </Button>
          </div>
        )}
      >
        <Loading fallback={<Skeleton />}>
          <Show
            when={items().length}
            fallback={
              <div class="rounded-[20px] bg-card p-8 text-center ring-1 ring-foreground/5">
                <span class="mx-auto inline-flex size-14 items-center justify-center rounded-full bg-secondary text-muted-foreground">
                  <Icon name="receipt" class="size-6" />
                </span>
                <p class="mt-4 font-semibold">No payments yet</p>
                <p class="mt-1 text-sm text-muted-foreground">
                  When the front desk records a payment for you, it shows up here.
                </p>
              </div>
            }
          >
            <div class="grid gap-5">
              <For each={byYear(items())}>
                {(g) => (
                  <section>
                    <h2 class="mb-2 px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      {g.year}
                    </h2>
                    <ul class="divide-y divide-border overflow-hidden rounded-[20px] bg-card ring-1 ring-foreground/5">
                      <For each={g.items}>{(p) => <PaymentRow payment={p} />}</For>
                    </ul>
                  </section>
                )}
              </For>
            </div>
          </Show>
        </Loading>
      </Errored>
    </>
  );
}
