import { Title } from '@solidjs/meta';
import { createSignal, For, onSettled, Show } from 'solid-js';
import { CheckInRowItem } from '~/components/app/check-in-row';
import { EmptyState, LoadingBlock, PageHeader, Panel } from '~/components/app/common';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import { listCheckIns } from '~/lib/data';
import type { CheckInItem } from '~/lib/data/types';
import { pageTitle } from '~/lib/gym';
import { me } from '~/lib/session';
import { cn } from '~/lib/utils';

const POLL_MS = 10_000;
const isRefused = (r: CheckInItem) => r.result === 'denied' || r.result === 'invalid';

export default function Today() {
  const [rows, setRows] = createSignal<CheckInItem[] | null>(null);
  const [failed, setFailed] = createSignal(false);
  const [filter, setFilter] = createSignal<'all' | 'refused'>('all');

  onSettled(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const poll = async () => {
      try {
        const current = rows();
        const since = current?.[0]?.at;
        const page = await listCheckIns({ date: 'today', since });
        if (stopped) return;
        setRows(since ? [...page.items, ...(current ?? [])] : page.items);
        setFailed(false);
      } catch {
        setFailed(true);
      }
      if (!stopped) timer = setTimeout(() => void poll(), POLL_MS);
    };
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  });

  const shown = () => (filter() === 'all' ? (rows() ?? []) : (rows() ?? []).filter(isRefused));
  const refusedCount = () => (rows() ?? []).filter(isRefused).length;

  return (
    <>
      <Title>{pageTitle('Today')}</Title>
      <PageHeader
        title="Today"
        back={
          me()?.user.role === 'admin'
            ? { href: '/admin/more', label: 'More', phoneOnly: true }
            : undefined
        }
        description="Check-ins and refused attempts at the door. Updates every 10 seconds."
        actions={
          <Button as="a" href="/admin/check-in" class="h-11 gap-2 rounded-full px-5">
            <Icon name="userCheck" class="size-4" /> Manual check-in
          </Button>
        }
      />
      <div class="mb-4 flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter">
        <For each={['all', 'refused'] as const}>
          {(f) => (
            <button
              role="tab"
              aria-selected={filter() === f ? 'true' : 'false'}
              onClick={() => setFilter(f)}
              class={cn(
                'h-10 rounded-full px-4 text-sm font-medium ring-1 ring-border transition-colors',
                filter() === f
                  ? 'bg-primary text-primary-foreground ring-primary'
                  : 'bg-card hover:bg-secondary',
              )}
            >
              {f === 'all' ? 'All' : 'Refused'}
              <Show when={f === 'refused' && rows()}>
                <span class="ml-1.5 tabular-nums opacity-70">{refusedCount()}</span>
              </Show>
            </button>
          )}
        </For>
        <Show when={failed()}>
          <span role="status" class="text-sm text-danger">
            Can't reach the server. Retrying…
          </span>
        </Show>
      </div>
      <Panel>
        <Show when={rows()} fallback={<LoadingBlock />}>
          <Show
            when={shown().length}
            fallback={
              <EmptyState
                title={filter() === 'all' ? 'No check-ins yet today' : 'No refused attempts'}
              />
            }
          >
            <ul class="divide-y divide-border" aria-live="polite">
              <For each={shown()}>{(row) => <CheckInRowItem row={row} />}</For>
            </ul>
          </Show>
        </Show>
      </Panel>
    </>
  );
}
