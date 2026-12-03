import { Title } from '@solidjs/meta';
import { RoleGuard } from '~/components/app/role-guard';
import { createDeferred, createSignal, For, Loading, refresh, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import { EmptyState, LoadingBlock, PageHeader } from '~/components/app/common';
import { PlanForm } from '~/components/app/plan-form';
import { SideSheet } from '~/components/app/side-sheet';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import { listPlans, savePlan } from '~/lib/data';
import type { Plan } from '~/lib/data/types';
import { formatDuration, formatMoney } from '~/lib/format';
import { pageTitle } from '~/lib/gym';
import { cn } from '~/lib/utils';

function PlansPage() {
  const [showArchived, setShowArchived] = createSignal(false);
  const plans = createDeferred(() => listPlans(showArchived()));
  const [editing, setEditing] = createSignal<Plan | null>(null);
  const [sheetOpen, setSheetOpen] = createSignal(false);
  const [dirty, setDirty] = createSignal(false);
  let requestSheetClose: () => void = () => setSheetOpen(false);
  const openSheet = (p: Plan | null) => {
    setEditing(p);
    setDirty(false);
    setSheetOpen(true);
  };

  async function setActive(p: Plan, isActive: boolean) {
    await savePlan({ ...p, isActive });
    toast.success(isActive ? `${p.name} restored` : `${p.name} archived`);
    refresh(plans);
  }

  return (
    <>
      <Title>{pageTitle('Plans')}</Title>
      <PageHeader
        title="Plans"
        back={{ href: '/admin/more', label: 'More', phoneOnly: true }}
        description="The plans members pick at sign-up. A record of what's agreed at the desk, not a payment."
        actions={
          <>
            <Button as="a" href="/admin/plans/new" class="h-11 gap-2 rounded-full px-5 lg:hidden">
              <Icon name="plus" class="size-4" /> Add plan
            </Button>
            <Button
              class="hidden h-11 gap-2 rounded-full px-5 lg:inline-flex"
              onClick={() => openSheet(null)}
            >
              <Icon name="plus" class="size-4" /> Add plan
            </Button>
          </>
        }
      />
      <label class="mb-4 inline-flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          class="size-5 accent-primary"
          checked={showArchived()}
          onChange={(e) => setShowArchived(e.currentTarget.checked)}
        />
        Show archived plans
      </label>
      <Loading fallback={<LoadingBlock />}>
        <Show
          when={plans().length}
          fallback={<EmptyState title="No plans yet" body="Add the plans you sell at the desk." />}
        >
          <ul class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <For each={plans()}>
              {(p) => (
                <li
                  class={cn(
                    'flex flex-col rounded-[20px] bg-card p-5 ring-1 ring-foreground/5',
                    !p.isActive && 'opacity-70',
                  )}
                >
                  <div class="flex items-start justify-between gap-2">
                    <h2 class="text-lg font-semibold">{p.name}</h2>
                    <Show when={!p.isActive}>
                      <span class="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold">
                        Archived
                      </span>
                    </Show>
                  </div>
                  <p class="mt-1 font-display text-3xl font-bold tabular-nums">
                    {formatMoney(p.priceMinor, p.currency)}
                  </p>
                  <p class="mt-1 text-sm text-muted-foreground">
                    {formatDuration(p)}
                    {p.visitLimit ? ` · ${p.visitLimit} visits` : ' · Unlimited visits'}
                  </p>
                  <Show when={p.description}>
                    <p class="mt-2 text-sm">{p.description}</p>
                  </Show>
                  <div class="mt-auto flex gap-2 pt-4">
                    <Button
                      as="a"
                      href={`/admin/plans/${p.id}`}
                      variant="outline"
                      class="h-10 flex-1 rounded-full lg:hidden"
                    >
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      class="hidden h-10 flex-1 rounded-full lg:inline-flex"
                      onClick={() => openSheet(p)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      class="h-10 flex-1 rounded-full"
                      onClick={() => setActive(p, !p.isActive)}
                    >
                      {p.isActive ? 'Archive' : 'Restore'}
                    </Button>
                  </div>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </Loading>
      <SideSheet
        open={sheetOpen()}
        title={editing() ? 'Edit plan' : 'Add plan'}
        description="Changes don't affect existing memberships."
        dirty={dirty()}
        confirmText="Discard your changes?"
        onClose={() => setSheetOpen(false)}
        closeRef={(fn) => (requestSheetClose = fn)}
      >
        <div class="flex min-h-0 flex-1 flex-col" onInput={() => setDirty(true)}>
          <PlanForm
            plan={editing()}
            variant="sheet"
            onCancel={() => requestSheetClose()}
            onSaved={() => {
              setDirty(false);
              setSheetOpen(false);
              refresh(plans);
            }}
          />
        </div>
      </SideSheet>
    </>
  );
}

export default function Plans() {
  return (
    <RoleGuard roles={['admin']}>
      <PlansPage />
    </RoleGuard>
  );
}
