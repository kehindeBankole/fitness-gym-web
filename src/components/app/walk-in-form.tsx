import { createMemo, createSignal, For, Loading, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import { bigButton, Field, selectClass, TextField } from '~/components/app/common';
import { PHOTO_MAX_BYTES, PhotoPicker, photoErrorText } from '~/components/app/photo-picker';
import { Button } from '~/components/ui/button';
import { ApiError } from '~/lib/api';
import { createWalkIn, listPlans, uploadMemberPhoto } from '~/lib/data';
import type { Member } from '~/lib/data/types';
import { errorMessage, formatDuration } from '~/lib/format';
import { apiFieldErrors, createFormErrors, email, phone, required } from '~/lib/form';
import { cn } from '~/lib/utils';

export const walkInResult = (m: Member) =>
  m.status === 'pending'
    ? 'Their plan waits in Approvals until an admin approves it.'
    : 'They can pick a plan in the app, or you can add one from their profile.';

type WalkInFormProps = {
  variant: 'page' | 'sheet';
  onCreated: (member: Member) => void;
  onCancel?: () => void;
  onDirty?: () => void;
};

/** Walk-in registration. As a page it ends with one button; in a sheet it has a sticky footer. */
export function WalkInForm(props: WalkInFormProps) {
  const plans = createMemo(() => listPlans());
  const [photo, setPhoto] = createSignal<{ file: File; url: string } | null>(null);
  const [photoError, setPhotoError] = createSignal<string | null>(null);
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);
  let form!: HTMLFormElement;
  const v = createFormErrors({
    firstName: [required('first name')],
    lastName: [required('last name')],
    email: [required('email'), email],
    phone: [required('phone number'), phone],
    ecPhone: [phone],
  });

  async function submit() {
    if (!v.validate(form)) return;
    const f = new FormData(form);
    setBusy(true);
    setError(null);
    try {
      const member = await createWalkIn({
        firstName: String(f.get('firstName')).trim(),
        lastName: String(f.get('lastName')).trim(),
        email: String(f.get('email')).trim(),
        phone: String(f.get('phone')).trim(),
        emergencyContactName: String(f.get('ecName') || '').trim() || undefined,
        emergencyContactPhone: String(f.get('ecPhone') || '').trim() || undefined,
        planId: String(f.get('planId') || '') || undefined,
      });
      const p = photo();
      if (p) {
        try {
          await uploadMemberPhoto(member.id, p.file);
        } catch (err) {
          toast.error(
            `${photoErrorText(err instanceof ApiError ? err.status : null)} Add it from their profile.`,
          );
        }
      }
      props.onCreated(member);
    } catch (err) {
      const fields =
        err instanceof ApiError
          ? apiFieldErrors(err.body, {
              email: ['email', 'email'],
              phone: ['phone', 'phone number'],
              firstName: ['firstName', 'first name'],
              lastName: ['lastName', 'last name'],
              emergencyContactPhone: ['ecPhone', 'emergency contact phone'],
            })
          : {};
      if (Object.keys(fields).length) v.fail(form, fields);
      else setError(err instanceof ApiError ? errorMessage(err) : 'No connection. Try again.');
    } finally {
      setBusy(false);
    }
  }

  const sheet = () => props.variant === 'sheet';

  return (
    <form
      ref={form}
      class={cn(sheet() ? 'flex min-h-0 flex-1 flex-col' : 'grid gap-5')}
      {...v.formProps}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div class={cn('grid gap-5', sheet() && 'min-h-0 flex-1 overflow-y-auto px-6 py-5')}>
        <PhotoPicker
          previewUrl={photo()?.url ?? null}
          error={photoError()}
          label="Take a photo"
          onPick={(file, url) => {
            if (file.size > PHOTO_MAX_BYTES) return setPhotoError(photoErrorText(413));
            setPhotoError(null);
            setPhoto({ file, url });
            props.onDirty?.();
          }}
        />
        <div class="grid gap-3 sm:grid-cols-2">
          <TextField form={v} name="firstName" label="First name" />
          <TextField form={v} name="lastName" label="Last name" />
          <TextField form={v} name="email" label="Email" type="email" />
          <TextField form={v} name="phone" label="Phone" type="tel" />
          <TextField form={v} name="ecName" label="Emergency contact name" optional />
          <TextField form={v} name="ecPhone" label="Emergency contact phone" type="tel" optional />
        </div>
        <Field label="Plan agreed at the desk" for="planId" optional>
          <Loading
            fallback={
              <select class={selectClass} disabled aria-label="Loading plans">
                <option>Loading plans…</option>
              </select>
            }
          >
            <select id="planId" name="planId" class={selectClass}>
              <option value="">No plan yet (member picks in the app)</option>
              <For each={plans()}>
                {(p) => (
                  <option value={p.id}>
                    {p.name} · {formatDuration(p)}
                  </option>
                )}
              </For>
            </select>
          </Loading>
        </Field>
        <Show when={error()}>
          <p role="alert" class="rounded-input bg-danger/10 px-3.5 py-3 text-sm text-danger">
            {error()}
          </p>
        </Show>
        <Show when={!sheet()}>
          <Button type="submit" class={bigButton} disabled={busy()}>
            {busy() ? 'Registering…' : 'Register member'}
          </Button>
        </Show>
      </div>
      <Show when={sheet()}>
        <div class="flex justify-end gap-2 border-t border-border px-6 py-4">
          <Button
            type="button"
            variant="outline"
            class="h-12 rounded-full px-6"
            onClick={() => props.onCancel?.()}
          >
            Cancel
          </Button>
          <Button type="submit" class="h-12 rounded-full px-6" disabled={busy()}>
            {busy() ? 'Registering…' : 'Register member'}
          </Button>
        </div>
      </Show>
    </form>
  );
}
