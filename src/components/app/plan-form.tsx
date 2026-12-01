import { createSignal, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import { Field, inputClass, selectClass, TextField } from '~/components/app/common';
import { Button } from '~/components/ui/button';
import { savePlan } from '~/lib/data';
import type { DurationUnit, Plan } from '~/lib/data/types';
import { errorMessage } from '~/lib/format';
import { createFormErrors } from '~/lib/form';

export function PlanForm(props: {
  plan: Plan | null;
  variant: 'page' | 'sheet';
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [error, setError] = createSignal<string | null>(null);
  const [busy, setBusy] = createSignal(false);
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
  const sheet = () => props.variant === 'sheet';
  return (
    <form
      class={sheet() ? 'flex min-h-0 flex-1 flex-col' : 'grid gap-4'}
      {...v.formProps}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!v.validate(e.currentTarget)) return;
        const f = new FormData(e.currentTarget);
        setBusy(true);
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
        } finally {
          setBusy(false);
        }
      }}
    >
      <div
        class={
          sheet()
            ? 'grid min-h-0 flex-1 content-start gap-4 overflow-y-auto px-6 py-5'
            : 'grid gap-4'
        }
      >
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
            <select
              id="currency"
              name="currency"
              class={selectClass}
              value={p()?.currency ?? 'NGN'}
            >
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
          <textarea
            id="description"
            name="description"
            rows="2"
            class={inputClass + ' h-auto py-3'}
          >
            {p()?.description ?? ''}
          </textarea>
        </Field>
        <Show when={error()}>
          <p role="alert" class="text-sm text-danger">
            {error()}
          </p>
        </Show>
      </div>
      <div
        class={
          sheet()
            ? 'flex justify-end gap-2 border-t border-border px-6 py-4'
            : 'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'
        }
      >
        <Button
          type="button"
          variant="outline"
          class="h-12 rounded-full px-6"
          onClick={() => props.onCancel()}
        >
          Cancel
        </Button>
        <Button type="submit" class="h-12 rounded-full px-6" loading={busy()}>
          Save plan
        </Button>
      </div>
    </form>
  );
}
