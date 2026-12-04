import { Title } from '@solidjs/meta';
import { useSearchParams } from '@solidjs/router';
import {
  createDeferred,
  createEffect,
  createSignal,
  For,
  isPending,
  Loading,
  refresh,
  Show,
} from 'solid-js';
import {
  EmptyState,
  Field,
  inputClass,
  LoadingBlock,
  PageHeader,
  Panel,
} from '~/components/app/common';
import { methodLabel, METHODS, PaymentItem } from '~/components/app/payments';
import { Segmented } from '~/components/app/segmented';
import { Button } from '~/components/ui/button';
import { listPayments } from '~/lib/data';
import type { PaymentMethod } from '~/lib/data/types';
import { Icon } from '~/components/icons';
import { createDebounced } from '~/lib/debounce';
import { formatMoney, formatRange, monthsAgoIso, todayIso } from '~/lib/format';
import { pageTitle } from '~/lib/gym';
import { me } from '~/lib/session';
import { cn } from '~/lib/utils';

const PAGE_SIZE = 50;
const CURRENCY = 'NGN';
const monthStart = () => `${todayIso().slice(0, 8)}01`;

type MethodFilter = PaymentMethod | 'all';

const PRESETS: { label: string; from: () => string }[] = [
  { label: 'This month', from: monthStart },
  { label: '1 month', from: () => monthsAgoIso(1) },
  { label: '2 months', from: () => monthsAgoIso(2) },
  { label: '3 months', from: () => monthsAgoIso(3) },
  { label: '6 months', from: () => monthsAgoIso(6) },
  { label: '1 year', from: () => monthsAgoIso(12) },
];

const chipClass = (selected: boolean) =>
  cn(
    'h-9 shrink-0 rounded-full px-4 text-sm whitespace-nowrap transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40 motion-reduce:transition-none',
    selected
      ? 'bg-lime font-semibold text-primary'
      : 'bg-card text-muted-foreground ring-1 ring-border hover:text-foreground',
  );

export default function Payments() {
  const [params, setParams] = useSearchParams<{
    from: string;
    to: string;
    method: string;
    page: string;
    q: string;
  }>();
  const from = () => (typeof params.from === 'string' ? params.from : monthStart());
  const to = () => (typeof params.to === 'string' ? params.to : todayIso());
  const method = (): MethodFilter =>
    METHODS.some((m) => m.value === params.method) ? (params.method as PaymentMethod) : 'all';
  const page = () => Math.max(1, Number(params.page) || 1);
  const search = () => (typeof params.q === 'string' ? params.q : '');
  const [query, setQuery] = createSignal(search);
  const q = createDebounced(query, search(), 300);
  createEffect(
    () => q().trim(),
    (value) => {
      if (value !== search()) set({ q: value || undefined });
    },
  );
  const activePreset = () =>
    to() === todayIso() ? PRESETS.find((p) => p.from() === from())?.label : undefined;

  const data = createDeferred(() =>
    listPayments({
      from: from(),
      to: to(),
      method: method() === 'all' ? undefined : (method() as PaymentMethod),
      q: search() || undefined,
      page: page(),
      pageSize: PAGE_SIZE,
    }),
  );
  const pages = () => Math.max(1, Math.ceil(data().total / PAGE_SIZE));
  const set = (
    next: Partial<Record<'from' | 'to' | 'method' | 'page' | 'q', string | undefined>>,
  ) => setParams({ page: undefined, ...next }, { replace: true });
  const currency = () => data().items[0]?.currency ?? CURRENCY;

  return (
    <>
      <Title>{pageTitle('Payments')}</Title>
      <PageHeader
        title="Payments"
        description="Every payment recorded at the desk. Voided payments are listed but not counted."
        back={{ href: '/admin/more', label: 'More', phoneOnly: true }}
      />
      <div class="grid gap-4">
        <Panel class="grid gap-4">
          <div class="relative">
            <Icon
              name="search"
              class="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="text"
              inputmode="search"
              aria-label="Search payments by member name or email"
              placeholder="Search name or email"
              value={query()}
              onInput={(e) => setQuery(e.currentTarget.value)}
              class={cn(inputClass, 'pr-12 pl-11')}
            />
            <Show when={query()}>
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery('')}
                class="absolute top-1/2 right-2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <Icon name="x" class="size-4" />
              </button>
            </Show>
          </div>
          <div
            role="group"
            aria-label="Date range"
            class="-mx-5 flex gap-2 overflow-x-auto px-5 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <For each={PRESETS}>
              {(p) => (
                <button
                  type="button"
                  aria-pressed={activePreset() === p.label ? 'true' : 'false'}
                  onClick={() =>
                    set({ from: p.label === 'This month' ? undefined : p.from(), to: undefined })
                  }
                  class={chipClass(activePreset() === p.label)}
                >
                  {p.label}
                </button>
              )}
            </For>
            <Show when={!activePreset()}>
              <span class={cn(chipClass(true), 'inline-flex items-center')}>Custom</span>
            </Show>
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <Field label="From" for="pay-from">
              <input
                id="pay-from"
                type="date"
                value={from()}
                max={to()}
                onChange={(e) => e.currentTarget.value && set({ from: e.currentTarget.value })}
                class={inputClass}
              />
            </Field>
            <Field label="To" for="pay-to">
              <input
                id="pay-to"
                type="date"
                value={to()}
                min={from()}
                max={todayIso()}
                onChange={(e) => e.currentTarget.value && set({ to: e.currentTarget.value })}
                class={inputClass}
              />
            </Field>
          </div>
          <Segmented<MethodFilter>
            label="Payment method"
            value={method()}
            onChange={(m) => set({ method: m === 'all' ? undefined : m })}
            segments={[{ value: 'all', label: 'All' }, ...METHODS]}
          />
        </Panel>

        <Loading fallback={<LoadingBlock />}>
          <div class={cn('grid gap-4 transition-opacity', isPending(data) && 'opacity-60')}>
            <div class="grid gap-3 sm:grid-cols-4">
              <div class="rounded-[20px] bg-primary p-5 text-primary-foreground sm:col-span-1">
                <p class="text-sm opacity-80">Received · {formatRange(from(), to())}</p>
                <p class="mt-1 font-display text-[32px] leading-none font-bold tabular-nums">
                  {formatMoney(data().totals.amountMinor, currency())}
                </p>
                <p class="mt-1 text-sm opacity-80">
                  {data().totals.count} {data().totals.count === 1 ? 'payment' : 'payments'}
                </p>
              </div>
              <For each={METHODS}>
                {(m) => {
                  const row = () => data().totals.byMethod.find((b) => b.method === m.value);
                  return (
                    <div class="rounded-[20px] bg-card p-5 ring-1 ring-border">
                      <p class="text-sm text-muted-foreground">{methodLabel(m.value)}</p>
                      <p class="mt-1 font-display text-2xl leading-none font-bold tabular-nums">
                        {formatMoney(row()?.amountMinor ?? 0, currency())}
                      </p>
                      <p class="mt-1 text-sm text-muted-foreground">{row()?.count ?? 0}</p>
                    </div>
                  );
                }}
              </For>
            </div>

            <Panel>
              <Show
                when={data().items.length}
                fallback={
                  <EmptyState
                    title={search() ? 'No payments match' : 'No payments in this range'}
                    body={
                      search()
                        ? 'Check the spelling, or try a wider date range.'
                        : 'Try a wider date range or another method.'
                    }
                  />
                }
              >
                <ul class="divide-y divide-border">
                  <For each={data().items}>
                    {(p) => (
                      <PaymentItem
                        payment={p}
                        showMember
                        canVoid={me()?.user.role === 'admin'}
                        onChanged={() => refresh(data)}
                      />
                    )}
                  </For>
                </ul>
                <Show when={pages() > 1}>
                  <div class="mt-4 flex items-center justify-between gap-2">
                    <Button
                      variant="outline"
                      class="h-11 rounded-full px-5"
                      disabled={page() === 1}
                      onClick={() => set({ page: String(page() - 1) })}
                    >
                      Previous
                    </Button>
                    <span class="text-sm text-muted-foreground">
                      Page {page()} of {pages()}
                    </span>
                    <Button
                      variant="outline"
                      class="h-11 rounded-full px-5"
                      disabled={page() >= pages()}
                      onClick={() => setParams({ page: String(page() + 1) }, { replace: true })}
                    >
                      Next
                    </Button>
                  </div>
                </Show>
              </Show>
            </Panel>
          </div>
        </Loading>
      </div>
    </>
  );
}
