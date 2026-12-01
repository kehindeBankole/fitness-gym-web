import { Title } from '@solidjs/meta';
import { createSignal, For, onSettled, Show } from 'solid-js';
import { Segmented } from '~/components/app/segmented';
import { CheckInRowItem } from '~/components/app/check-in-row';
import { EmptyState, LoadingBlock, PageHeader, Panel } from '~/components/app/common';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import { listCheckIns } from '~/lib/data';
import type { CheckInItem } from '~/lib/data/types';
import { pageTitle } from '~/lib/gym';
import { me } from '~/lib/session';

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
      <div class="mb-4 grid gap-2 sm:max-w-sm">
        <Segmented
          label="Show"
          showCounts={!!rows()}
          class="sm:[&_span.tabular-nums]:inline [&_span.tabular-nums]:hidden"
          segments={[
            { value: 'all', label: 'All', count: rows()?.length },
            { value: 'refused', label: 'Refused', count: refusedCount() },
          ]}
          value={filter()}
          onChange={setFilter}
        />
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
