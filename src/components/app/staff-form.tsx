import { createSignal, For, Show } from 'solid-js';
import { bigButton, TextField } from '~/components/app/common';
import { Button } from '~/components/ui/button';
import { ApiError } from '~/lib/api';
import { createStaff } from '~/lib/data';
import type { StaffMember, StaffRole } from '~/lib/data/types';
import { errorMessage } from '~/lib/format';
import { apiFieldErrors, createFormErrors, email, required } from '~/lib/form';
import { cn } from '~/lib/utils';

export const roleOptions: { value: StaffRole; label: string; description: string }[] = [
  { value: 'staff', label: 'Staff', description: 'Front desk: check-ins, walk-ins and members.' },
  {
    value: 'admin',
    label: 'Admin',
    description: 'Everything staff can do, plus plans, approvals, the door code and staff.',
  },
];

/** Add a staff account. Calls onCreated with the one-time password, which the caller shows once. */
export function StaffForm(props: {
  variant: 'page' | 'sheet';
  onCreated: (staff: StaffMember, temporaryPassword: string) => void;
  onCancel: () => void;
}) {
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);
  const v = createFormErrors({
    firstName: [required('first name')],
    lastName: [required('last name')],
    email: [required('email'), email],
  });
  const sheet = () => props.variant === 'sheet';

  async function submit(form: HTMLFormElement) {
    if (!v.validate(form)) return;
    const f = new FormData(form);
    setBusy(true);
    setError(null);
    try {
      const res = await createStaff({
        firstName: String(f.get('firstName')).trim(),
        lastName: String(f.get('lastName')).trim(),
        email: String(f.get('email')).trim(),
        role: (String(f.get('role')) as StaffRole) || 'staff',
      });
      props.onCreated(res.staff, res.temporaryPassword);
    } catch (err) {
      const fields =
        err instanceof ApiError
          ? apiFieldErrors(err.body, {
              email: ['email', 'email'],
              firstName: ['firstName', 'first name'],
              lastName: ['lastName', 'last name'],
            })
          : {};
      if (Object.keys(fields).length) v.fail(form, fields);
      else setError(err instanceof ApiError ? errorMessage(err) : 'No connection. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      class={sheet() ? 'flex min-h-0 flex-1 flex-col' : 'grid gap-5'}
      {...v.formProps}
      onSubmit={(e) => {
        e.preventDefault();
        void submit(e.currentTarget);
      }}
    >
      <div
        class={cn(
          'grid gap-4',
          sheet() && 'min-h-0 flex-1 content-start overflow-y-auto px-6 py-5',
        )}
      >
        <div class="grid gap-3 sm:grid-cols-2">
          <TextField form={v} name="firstName" label="First name" />
          <TextField form={v} name="lastName" label="Last name" />
        </div>
        <TextField form={v} name="email" label="Email" type="email" />
        <fieldset class="grid gap-2">
          <legend class="mb-1.5 text-[13px] leading-[18px] font-medium">Role</legend>
          <For each={roleOptions}>
            {(r) => (
              <label class="flex cursor-pointer items-start gap-3 rounded-input p-4 ring-1 ring-border has-[:checked]:ring-2 has-[:checked]:ring-primary">
                <input
                  type="radio"
                  name="role"
                  value={r.value}
                  checked={r.value === 'staff'}
                  class="mt-0.5 size-5 accent-primary"
                />
                <span>
                  <span class="block font-medium">{r.label}</span>
                  <span class="block text-sm text-muted-foreground">{r.description}</span>
                </span>
              </label>
            )}
          </For>
        </fieldset>
        <Show when={error()}>
          <p role="alert" class="rounded-input bg-danger/10 px-3.5 py-3 text-sm text-danger">
            {error()}
          </p>
        </Show>
        <Show when={!sheet()}>
          <Button type="submit" class={bigButton} disabled={busy()}>
            {busy() ? 'Creating…' : 'Create account'}
          </Button>
        </Show>
      </div>
      <Show when={sheet()}>
        <div class="flex justify-end gap-2 border-t border-border px-6 py-4">
          <Button
            type="button"
            variant="outline"
            class="h-12 rounded-full px-6"
            onClick={() => props.onCancel()}
          >
            Cancel
          </Button>
          <Button type="submit" class="h-12 rounded-full px-6" disabled={busy()}>
            {busy() ? 'Creating…' : 'Create account'}
          </Button>
        </div>
      </Show>
    </form>
  );
}
