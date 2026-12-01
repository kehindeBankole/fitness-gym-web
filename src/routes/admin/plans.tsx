import { Title } from '@solidjs/meta';
import { createMemo, createSignal, For, Loading, refresh, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import {
  EmptyState,
  Field,
  inputClass,
  LoadingBlock,
  PageHeader,
  selectClass,
  TextField,
} from '~/components/app/common';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '~/components/ui/dialog';
import { listPlans, savePlan } from '~/lib/data';
import type { DurationUnit, Plan } from '~/lib/data/types';
import { errorMessage, formatDuration, formatMoney } from '~/lib/format';
import { createFormErrors } from '~/lib/form';
import { pageTitle } from '~/lib/gym';
import { cn } from '~/lib/utils';

export default function Plans() {
  const [showArchived, setShowArchived] = createSignal(false);
  const plans = createMemo(() => listPlans(showArchived()));
  const [editing, setEditing] = createSignal<Plan | 'new' | null>(null);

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
        description="The plans members pick at sign-up. A record of what's agreed at the desk, not a payment."
        actions={
          <Button class="h-11 gap-2 rounded-full px-5" onClick={() => setEditing('new')}>
            <Icon name="plus" class="size-4" /> Add plan
          </Button>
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
                      variant="outline"
                      class="h-10 flex-1 rounded-full"
                      onClick={() => setEditing(p)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      class="h-10 flex-1 rounded-full"
                      onClick={() => void setActive(p, !p.isActive)}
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
      <Dialog open={editing() !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent class="sm:max-w-md">
          <Show when={editing()}>
            {(e) => (
              <PlanForm
                plan={e() === 'new' ? null : (e() as Plan)}
                onClose={() => setEditing(null)}
                onSaved={() => {
                  setEditing(null);
                  refresh(plans);
                }}
              />
            )}
          </Show>
        </DialogContent>
      </Dialog>
    </>
  );
}

function PlanForm(props: { plan: Plan | null; onClose: () => void; onSaved: () => void }) {
  const [error, setError] = createSignal<string | null>(null);
  const p = () => props.plan;
  const v = createFormErrors({
    name: [(x) => (x.trim() ? null : 'Enter a plan name.')],
    durationValue: [
      (x) => (/^\d+$/.test(x.trim()) && Number(x) >= 1 ? null : 'Enter a length of 1 or more.'),
    ],
    price: [(x) => (x.trim() !== '' && Number(x) >= 0 ? null : 'Enter a price, like 25000.')],
    visitLimit: [
      (x) =>
        !x.trim() || (/^\d+$/.test(x.trim()) && Number(x) >= 1)
          ? null
          : 'Enter 1 or more, or leave it empty for unlimited.',
    ],
  });
  return (
    <form
      class="grid gap-4"
      {...v.formProps}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!v.validate(e.currentTarget)) return;
        const f = new FormData(e.currentTarget);
        try {
          await savePlan({
            id: p()?.id,
            name: String(f.get('name')).trim(),
            durationValue: Number(f.get('durationValue')),
            durationUnit: f.get('durationUnit') as DurationUnit,
            description: String(f.get('description') || '').trim() || null,
            visitLimit: f.get('visitLimit') ? Number(f.get('visitLimit')) : null,
            priceMinor: Math.round(Number(f.get('price')) * 100),
            currency: String(f.get('currency')),
            isActive: p()?.isActive ?? true,
          });
          toast.success('Plan saved');
          props.onSaved();
        } catch (err) {
          setError(errorMessage(err));
        }
      }}
    >
      <DialogHeader>
        <DialogTitle>{p() ? 'Edit plan' : 'Add plan'}</DialogTitle>
        <DialogDescription>Changes don't affect existing memberships.</DialogDescription>
      </DialogHeader>
      <TextField form={v} name="name" label="Name" value={p()?.name ?? ''} />
      <div class="grid grid-cols-2 gap-3">
        <TextField
          form={v}
          name="durationValue"
          label="Length"
          type="number"
          value={String(p()?.durationValue ?? 1)}
        />
        <Field label="Unit" for="durationUnit">
          <select
            id="durationUnit"
            name="durationUnit"
            class={selectClass}
            value={p()?.durationUnit ?? 'month'}
          >
            <option value="day">Days</option>
            <option value="week">Weeks</option>
            <option value="month">Months</option>
          </select>
        </Field>
        <TextField
          form={v}
          name="price"
          label="Price"
          type="number"
          hint="Shown to members. Paid at the desk."
          value={p() ? String(p()!.priceMinor / 100) : ''}
        />
        <Field label="Currency" for="currency">
          <select id="currency" name="currency" class={selectClass} value={p()?.currency ?? 'NGN'}>
            <option value="NGN">NGN</option>
            <option value="USD">USD</option>
            <option value="GBP">GBP</option>
          </select>
        </Field>
      </div>
      <TextField
        form={v}
        name="visitLimit"
        label="Visit limit"
        type="number"
        optional
        hint="Leave empty for unlimited visits."
        value={p()?.visitLimit != null ? String(p()!.visitLimit) : ''}
      />
      <Field label="Description" for="description" optional>
        <textarea id="description" name="description" rows="2" class={inputClass + ' h-auto py-3'}>
          {p()?.description ?? ''}
        </textarea>
      </Field>
      <Show when={error()}>
        <p role="alert" class="text-sm text-danger">
          {error()}
        </p>
      </Show>
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          class="h-12 rounded-full px-6"
          onClick={() => props.onClose()}
        >
          Cancel
        </Button>
        <Button type="submit" class="h-12 rounded-full px-6">
          Save plan
        </Button>
      </DialogFooter>
    </form>
  );
}
