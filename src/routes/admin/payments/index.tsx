import { Title } from '@solidjs/meta';
import { useSearchParams } from '@solidjs/router';
import { createDeferred, For, isPending, Loading, refresh, Show } from 'solid-js';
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
import { formatMoney, todayIso } from '~/lib/format';
import { pageTitle } from '~/lib/gym';
import { me } from '~/lib/session';
import { cn } from '~/lib/utils';

const PAGE_SIZE = 50;
const CURRENCY = 'NGN';
const monthStart = () => `${todayIso().slice(0, 8)}01`;

type MethodFilter = PaymentMethod | 'all';

export default function Payments() {
  const [params, setParams] = useSearchParams<{
    from: string;
    to: string;
    method: string;
    page: string;
  }>();
  const from = () => (typeof params.from === 'string' ? params.from : monthStart());
  const to = () => (typeof params.to === 'string' ? params.to : todayIso());
  const method = (): MethodFilter =>
    METHODS.some((m) => m.value === params.method) ? (params.method as PaymentMethod) : 'all';
  const page = () => Math.max(1, Number(params.page) || 1);

  const data = createDeferred(() =>
    listPayments({
      from: from(),
      to: to(),
      method: method() === 'all' ? undefined : (method() as PaymentMethod),
      page: page(),
      pageSize: PAGE_SIZE,
    }),
  );
  const pages = () => Math.max(1, Math.ceil(data().total / PAGE_SIZE));
  const set = (next: Partial<Record<'from' | 'to' | 'method' | 'page', string | undefined>>) =>
    setParams({ page: undefined, ...next }, { replace: true });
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
        <Panel>
          <div class="grid gap-4 md:grid-cols-[1fr_1fr_minmax(0,1.4fr)] md:items-end">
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
            <Segmented<MethodFilter>
              label="Payment method"
              value={method()}
              onChange={(m) => set({ method: m === 'all' ? undefined : m })}
              segments={[{ value: 'all', label: 'All' }, ...METHODS]}
            />
          </div>
        </Panel>

        <Loading fallback={<LoadingBlock />}>
          <div class={cn('grid gap-4 transition-opacity', isPending(data) && 'opacity-60')}>
            <div class="grid gap-3 sm:grid-cols-4">
              <div class="rounded-[20px] bg-primary p-5 text-primary-foreground sm:col-span-1">
                <p class="text-sm opacity-80">Total</p>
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
                    title="No payments in this range"
                    body="Try a wider date range or another method."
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
