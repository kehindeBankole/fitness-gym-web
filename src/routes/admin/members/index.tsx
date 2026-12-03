import { Title } from '@solidjs/meta';
import { useSearchParams } from '@solidjs/router';
import {
  createDeferred,
  createEffect,
  createMemo,
  createSignal,
  For,
  isPending,
  Loading,
  onSettled,
  refresh,
  Show,
} from 'solid-js';
import { FilterChooser } from '~/components/app/filter-chooser';
import { Segmented } from '~/components/app/segmented';
import { toast } from 'solid-sonner';
import { SideSheet } from '~/components/app/side-sheet';
import { walkInResult, WalkInForm } from '~/components/app/walk-in-form';
import { rememberAsParent, restoreParentScroll } from '~/lib/back';
import {
  EmptyState,
  inputClass,
  LoadingBlock,
  MemberAvatar,
  PageHeader,
  StatusBadge,
} from '~/components/app/common';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import { listMembers, statusCounts } from '~/lib/data';
import type { MemberFilter, MemberListItem } from '~/lib/data/types';
import { createDebounced } from '~/lib/debounce';
import { formatDate } from '~/lib/format';
import { pageTitle } from '~/lib/gym';
import { me } from '~/lib/session';
import { cn } from '~/lib/utils';

const desktopPrimary: MemberFilter[] = ['all', 'active', 'pending', 'no_plan', 'expired'];
const phonePrimary: MemberFilter[] = ['all', 'active', 'pending'];
const labelOf = (v: MemberFilter) => filters.find((f) => f.value === v)?.label ?? v;

const filters: { value: MemberFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'no_plan', label: 'No plan yet' },
  { value: 'pending', label: 'Pending' },
  { value: 'expired', label: 'Expired' },
  { value: 'expiring', label: 'Ending in 7 days' },
  { value: 'frozen', label: 'Frozen' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'rejected', label: 'Not approved' },
];
const PAGE_SIZE = 20;

function toCsv(rows: MemberListItem[]) {
  const cell = (v: unknown) => `"${String(v ?? '').replaceAll('"', '""')}"`;
  const head = [
    'Member no',
    'First name',
    'Last name',
    'Email',
    'Phone',
    'Status',
    'Plan',
    'Starts',
    'Ends',
  ];
  const body = rows.map((m) =>
    [
      m.memberNo,
      m.firstName,
      m.lastName,
      m.email,
      m.phone,
      m.status,
      m.membership?.planName,
      m.membership?.endsAt,
    ]
      .map(cell)
      .join(','),
  );
  return [head.map(cell).join(','), ...body].join('\n');
}

export default function MembersList() {
  const [params, setParams] = useSearchParams<{ status: string; q: string }>();
  rememberAsParent('/admin/members');
  const [sheetOpen, setSheetOpen] = createSignal(false);
  const [dirty, setDirty] = createSignal(false);
  let requestSheetClose: () => void = () => setSheetOpen(false);
  let scrollRestored = false;
  // Local first so the chip responds at once; the URL follows for refresh and Back.
  const [status, setStatus] = createSignal<MemberFilter>(() =>
    filters.some((f) => f.value === params.status) ? (params.status as MemberFilter) : 'all',
  );
  const [query, setQuery] = createSignal(() => (typeof params.q === 'string' ? params.q : ''));
  const q = createDebounced(query, '', 250);
  createEffect(
    () => q(),
    (value) => setParams({ q: value || undefined }, { replace: true }),
  );
  const [page, setPage] = createSignal(1);
  const data = createDeferred(() => listMembers(q(), status(), page(), PAGE_SIZE));
  const counts = createMemo(() => statusCounts());
  const [moreAnchor, setMoreAnchor] = createSignal<HTMLElement | null>(null);
  const [wide, setWide] = createSignal(window.matchMedia('(min-width: 768px)').matches);
  onSettled(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const update = () => setWide(mq.matches);
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  });
  // Desktop: 5 segments + More. Phone: 3 segments + More, labels only.
  const segmentLabel: Partial<Record<MemberFilter, string>> = { no_plan: 'No plan' };
  const primary = () =>
    (wide() ? desktopPrimary : phonePrimary).map((v) => ({
      value: v,
      label: segmentLabel[v] ?? labelOf(v),
    }));
  const secondary = () =>
    filters.filter((f) => !(wide() ? desktopPrimary : phonePrimary).includes(f.value));
  const moreSelected = () => secondary().some((f) => f.value === status());
  function pick(v: MemberFilter) {
    setStatus(v);
    setPage(1);
    setParams({ status: v === 'all' ? undefined : v }, { replace: true });
  }
  const refreshing = () => isPending(() => data());
  createEffect(
    () => data().items.length,
    (n) => {
      if (n && !scrollRestored) {
        scrollRestored = true;
        restoreParentScroll('/admin/members');
      }
    },
  );
  const pages = () => Math.max(1, Math.ceil(data().total / PAGE_SIZE));

  async function exportCsv() {
    const items: MemberListItem[] = [];
    for (let page = 1; ; page++) {
      const res = await listMembers(q(), status(), page, 100);
      items.push(...res.items);
      if (items.length >= res.total || res.items.length === 0) break;
    }
    const all = { items };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([toCsv(all.items)], { type: 'text/csv' }));
    a.download = `members-${status()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <>
      <Title>{pageTitle('Members')}</Title>
      <PageHeader
        title="Members"
        back={
          me()?.user.role === 'staff'
            ? { href: '/admin/more', label: 'More', phoneOnly: true }
            : undefined
        }
        actions={
          <>
            <Show when={me()?.user.role === 'admin'}>
              <Button
                variant="outline"
                class="h-11 gap-2 rounded-full px-5"
                onClick={() => exportCsv()}
              >
                <Icon name="download" class="size-4" /> Export CSV
              </Button>
            </Show>
            <Button as="a" href="/admin/walk-in" class="h-11 gap-2 rounded-full px-5 lg:hidden">
              <Icon name="userPlus" class="size-4" /> Walk-in
            </Button>
            <Button
              class="hidden h-11 gap-2 rounded-full px-5 lg:inline-flex"
              onClick={() => {
                setDirty(false);
                setSheetOpen(true);
              }}
            >
              <Icon name="userPlus" class="size-4" /> Walk-in
            </Button>
          </>
        }
      />
      <div class="relative mb-3">
        <Icon
          name="search"
          class="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          aria-label="Search members"
          placeholder="Search by name, phone, email or member number"
          value={query()}
          onInput={(e) => {
            setQuery(e.currentTarget.value);
            setPage(1);
          }}
          class={cn(inputClass, 'pl-11')}
        />
      </div>
      <Loading
        fallback={
          <div class="mb-4 h-[46px] rounded-[12px] border border-border bg-surface-muted" />
        }
      >
        <div class="mb-4">
          <Segmented
            label="Filter members"
            showCounts={wide()}
            segments={primary().map((f) => ({ ...f, count: counts()[f.value] }))}
            value={status()}
            onChange={pick}
            more={{
              label: moreSelected() ? labelOf(status()) : 'More',
              count: moreSelected() ? counts()[status()] : undefined,
              selected: moreSelected(),
              onOpen: (el) => setMoreAnchor(el),
            }}
          />
        </div>
        <Show when={moreAnchor()}>
          <FilterChooser
            title="Filter members"
            anchor={moreAnchor()}
            phone={!wide()}
            options={secondary().map((f) => ({ ...f, count: counts()[f.value] }))}
            value={status()}
            onPick={(v) => {
              setMoreAnchor(null);
              pick(v);
            }}
            onClose={() => setMoreAnchor(null)}
          />
        </Show>
      </Loading>

      <Loading fallback={<LoadingBlock />}>
        <Show
          when={data().items.length}
          fallback={<EmptyState title="No members match" body="Try another search or filter." />}
        >
          <div
            aria-busy={refreshing() ? 'true' : undefined}
            class={[
              'overflow-hidden rounded-[20px] bg-card ring-1 ring-foreground/5 transition-opacity duration-150',
              refreshing() && 'opacity-50',
            ]}
          >
            <table class="w-full text-sm">
              <thead class="hidden border-b border-border text-left text-xs text-muted-foreground uppercase md:table-header-group">
                <tr>
                  <th class="px-5 py-3 font-medium">Member</th>
                  <th class="px-3 py-3 font-medium">Plan</th>
                  <th class="px-3 py-3 font-medium">Status</th>
                  <th class="px-3 py-3 font-medium">Ends</th>
                  <th class="px-5 py-3 font-medium">Phone</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                <For each={data().items}>
                  {(m) => (
                    <tr class="relative flex items-center gap-3 px-4 py-3 hover:bg-secondary/40 md:table-row md:p-0">
                      <td class="min-w-0 flex-1 md:px-5 md:py-3">
                        <a
                          href={`/admin/members/${m.id}`}
                          class="flex items-center gap-3 after:absolute after:inset-0"
                        >
                          <MemberAvatar
                            firstName={m.firstName}
                            lastName={m.lastName}
                            photoUrl={m.photoUrl}
                          />
                          <span class="min-w-0">
                            <span class="block truncate font-medium">
                              {m.firstName} {m.lastName}
                            </span>
                            <span class="block text-xs text-muted-foreground">{m.memberNo}</span>
                          </span>
                        </a>
                      </td>
                      <td class="hidden px-3 md:table-cell">{m.membership?.planName || '—'}</td>
                      <td class="md:px-3">
                        <StatusBadge status={m.status} />
                      </td>
                      <td class="hidden px-3 tabular-nums md:table-cell">
                        {formatDate(m.membership?.endsAt)}
                      </td>
                      <td class="hidden px-5 tabular-nums md:table-cell">{m.phone ?? '—'}</td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>
          <div class="mt-4 flex items-center justify-between text-sm text-muted-foreground">
            <span>
              {data().total} member{data().total === 1 ? '' : 's'}
            </span>
            <Show when={pages() > 1}>
              <div class="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon-lg"
                  aria-label="Previous page"
                  disabled={page() === 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <Icon name="chevronLeft" />
                </Button>
                <span class="tabular-nums">
                  {page()} / {pages()}
                </span>
                <Button
                  variant="outline"
                  size="icon-lg"
                  aria-label="Next page"
                  disabled={page() >= pages()}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <Icon name="chevronRight" />
                </Button>
              </div>
            </Show>
          </div>
        </Show>
      </Loading>
      <SideSheet
        open={sheetOpen()}
        title="Walk-in"
        description="Register a new member at the desk."
        dirty={dirty()}
        confirmText="Discard this registration?"
        onClose={() => setSheetOpen(false)}
        closeRef={(fn) => (requestSheetClose = fn)}
      >
        <div class="flex min-h-0 flex-1 flex-col" onInput={() => setDirty(true)}>
          <WalkInForm
            variant="sheet"
            onDirty={() => setDirty(true)}
            onCancel={() => requestSheetClose()}
            onCreated={(m) => {
              setDirty(false);
              setSheetOpen(false);
              toast.success(`${m.firstName} is registered. ${walkInResult(m)}`);
              refresh(data);
              refresh(counts);
            }}
          />
        </div>
      </SideSheet>
    </>
  );
}
