import { Title } from '@solidjs/meta';
import { createMemo, createSignal, For, Loading, Show } from 'solid-js';
import {
  bigButton,
  Field,
  TextField,
  LoadingBlock,
  PageHeader,
  Panel,
  selectClass,
} from '~/components/app/common';
import { PHOTO_MAX_BYTES, PhotoPicker, photoErrorText } from '~/components/app/photo-picker';
import { toast } from 'solid-sonner';
import { ApiError } from '~/lib/api';
import { apiFieldErrors, createFormErrors, email, phone, required } from '~/lib/form';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import { createWalkIn, listPlans, uploadMemberPhoto } from '~/lib/data';
import type { Member } from '~/lib/data/types';
import { errorMessage, formatDuration } from '~/lib/format';
import { pageTitle } from '~/lib/gym';

export default function WalkIn() {
  const plans = createMemo(() => listPlans());
  const [photo, setPhoto] = createSignal<{ file: File; url: string } | null>(null);
  const [photoError, setPhotoError] = createSignal<string | null>(null);
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);
  const [created, setCreated] = createSignal<Member | null>(null);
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
      setCreated(member);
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

  return (
    <>
      <Title>{pageTitle('Walk-in')}</Title>
      <PageHeader title="Walk-in" description="Register a new member at the desk." />
      <div class="mx-auto max-w-2xl">
        <Show
          when={created()}
          fallback={
            <Panel>
              <form
                ref={form}
                class="grid gap-5"
                {...v.formProps}
                onSubmit={(e) => {
                  e.preventDefault();
                  void submit();
                }}
              >
                <PhotoPicker
                  previewUrl={photo()?.url ?? null}
                  error={photoError()}
                  label="Take a photo"
                  onPick={(file, url) => {
                    if (file.size > PHOTO_MAX_BYTES) return setPhotoError(photoErrorText(413));
                    setPhotoError(null);
                    setPhoto({ file, url });
                  }}
                />
                <div class="grid gap-3 sm:grid-cols-2">
                  <TextField form={v} name="firstName" label="First name" />
                  <TextField form={v} name="lastName" label="Last name" />
                  <TextField form={v} name="email" label="Email" type="email" />
                  <TextField form={v} name="phone" label="Phone" type="tel" />
                  <TextField form={v} name="ecName" label="Emergency contact name" optional />
                  <TextField
                    form={v}
                    name="ecPhone"
                    label="Emergency contact phone"
                    type="tel"
                    optional
                  />
                </div>
                <Field label="Plan agreed at the desk" for="planId" optional>
                  <Loading fallback={<LoadingBlock />}>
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
                  <p
                    role="alert"
                    class="rounded-input bg-danger/10 px-3.5 py-3 text-sm text-danger"
                  >
                    {error()}
                  </p>
                </Show>
                <Button type="submit" class={bigButton} disabled={busy()}>
                  {busy() ? 'Registering…' : 'Register member'}
                </Button>
              </form>
            </Panel>
          }
        >
          {(m) => (
            <Panel class="text-center">
              <span class="mx-auto inline-flex size-16 items-center justify-center rounded-full bg-success text-white">
                <Icon name="check" class="size-8" stroke-width={2.5} />
              </span>
              <h2 class="mt-4 font-display text-[32px] leading-none font-bold">
                {m().firstName} is registered
              </h2>
              <p class="mt-2 text-muted-foreground">
                Member no. <b class="text-foreground">{m().memberNo}</b>. An invite email is on its
                way. The sign-up waits in Approvals until an admin activates it.
              </p>
              <div class="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
                <Button
                  as="a"
                  href={`/admin/members/${m().id}`}
                  variant="outline"
                  class="h-14 rounded-full px-6"
                >
                  Open profile
                </Button>
                <Button
                  class={bigButton}
                  onClick={() => {
                    setCreated(null);
                    setPhoto(null);
                  }}
                >
                  Register another
                </Button>
              </div>
            </Panel>
          )}
        </Show>
      </div>
    </>
  );
}
