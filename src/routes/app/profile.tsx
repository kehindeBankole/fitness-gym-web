import { Title } from '@solidjs/meta';
import { useNavigate } from '@solidjs/router';
import { createMemo, createSignal, For, Loading, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import { bigButton, LoadingBlock, Panel, StatusBadge, TextField } from '~/components/app/common';
import { PHOTO_MAX_BYTES, PhotoPicker, photoErrorText } from '~/components/app/photo-picker';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import { ApiError } from '~/lib/api';
import { ACCOUNT_DATA_ROUTES_READY, logout, myCheckIns, updateMe, uploadMyPhoto } from '~/lib/data';
import { errorMessage, formatDate, formatDateTime } from '~/lib/format';
import { apiFieldErrors, createFormErrors, phone, required } from '~/lib/form';
import { pageTitle } from '~/lib/gym';
import { loadMe, me, signedOut } from '~/lib/session';

export default function Profile() {
  const navigate = useNavigate();
  const member = () => me()?.member ?? null;
  const ms = () => member()?.currentMembership ?? null;
  const visits = createMemo(() => myCheckIns());

  async function signOut() {
    await logout().catch(() => undefined);
    signedOut();
    navigate('/login', { replace: true });
  }

  return (
    <>
      <Title>{pageTitle('Profile')}</Title>
      <h1 class="mt-2 mb-5 font-display text-[40px] leading-none font-bold">Profile</h1>
      <div class="grid gap-4">
        <Panel>
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="text-sm text-muted-foreground">Member no. {member()?.memberNo ?? '—'}</p>
              <p class="mt-1 text-xl font-semibold">{ms()?.planName ?? 'No plan yet'}</p>
              <Show when={ms()?.startsAt}>
                <p class="mt-1 text-sm text-muted-foreground">
                  {formatDate(ms()?.startsAt)} to {formatDate(ms()?.endsAt)}
                </p>
              </Show>
            </div>
            <StatusBadge status={member()?.status ?? 'no_plan'} />
          </div>
          <Show
            when={
              member()?.status === 'no_plan' ||
              member()?.status === 'pending' ||
              member()?.status === 'rejected'
            }
          >
            <Button as="a" href="/app/plan" variant="outline" class="mt-4 h-11 rounded-full px-5">
              {member()?.status === 'pending' ? 'Change plan' : 'Choose your plan'}
            </Button>
          </Show>
        </Panel>

        <Panel title="Visits">
          <Loading fallback={<LoadingBlock />}>
            <p class="text-sm text-muted-foreground">
              <b class="text-foreground">{visits().stats.visitsThisMonth}</b> this month ·{' '}
              <b class="text-foreground">{visits().stats.totalVisits}</b> in total
            </p>
            <ul class="mt-3 divide-y divide-border">
              <For
                each={visits().items}
                fallback={<li class="py-3 text-sm text-muted-foreground">No visits yet.</li>}
              >
                {(c) => (
                  <li class="flex items-center justify-between py-3 text-sm">
                    <span>{formatDateTime(c.at)}</span>
                    <span class="text-muted-foreground">
                      {c.source === 'manual' ? 'At the desk' : 'Door'}
                    </span>
                  </li>
                )}
              </For>
            </ul>
          </Loading>
        </Panel>

        <Panel title="Your details">
          <DetailsForm />
        </Panel>

        <Panel title="Account">
          <div class="grid">
            <ul class="-mx-5 divide-y divide-border border-y border-border">
              <li>
                <a
                  href="/app/payments"
                  class="flex h-14 items-center gap-3 px-5 font-medium hover:bg-secondary/40"
                >
                  <Icon name="receipt" class="size-5 text-muted-foreground" />
                  <span class="flex-1">Payments</span>
                  <Icon name="chevronRight" class="size-5 text-muted-foreground" />
                </a>
              </li>
              <li>
                <a
                  href="/app/password"
                  class="flex h-14 items-center gap-3 px-5 font-medium hover:bg-secondary/40"
                >
                  <Icon name="key" class="size-5 text-muted-foreground" />
                  <span class="flex-1">Change password</span>
                  <Icon name="chevronRight" class="size-5 text-muted-foreground" />
                </a>
              </li>
              <li>
                <button
                  type="button"
                  class="flex h-14 w-full items-center gap-3 px-5 text-left font-medium hover:bg-secondary/40"
                  onClick={() => signOut()}
                >
                  <Icon name="logOut" class="size-5 text-muted-foreground" />
                  <span class="flex-1">Log out</span>
                  <Icon name="chevronRight" class="size-5 text-muted-foreground" />
                </button>
              </li>
            </ul>
            <Show
              when={ACCOUNT_DATA_ROUTES_READY}
              fallback={
                <p class="px-1 pt-2 text-xs text-muted-foreground">
                  Download my data and Delete my account are coming soon. Until then, ask the front
                  desk.
                </p>
              }
            >
              {null}
            </Show>
          </div>
        </Panel>
      </div>
    </>
  );
}

function DetailsForm() {
  const v = createFormErrors({
    firstName: [required('first name')],
    lastName: [required('last name')],
    phone: [required('phone number'), phone],
    ecPhone: [phone],
  });
  const m = () => me()?.member;
  const [saving, setSaving] = createSignal(false);
  const [photoBusy, setPhotoBusy] = createSignal(false);
  const [photoError, setPhotoError] = createSignal<string | null>(null);
  const [preview, setPreview] = createSignal<string | null>(() => me()?.member?.photoUrl ?? null);

  async function pickPhoto(file: File, url: string) {
    if (file.size > PHOTO_MAX_BYTES) return setPhotoError(photoErrorText(413));
    setPhotoError(null);
    setPreview(url);
    setPhotoBusy(true);
    try {
      const { photoUrl } = await uploadMyPhoto(file);
      setPreview(photoUrl);
      await loadMe();
      toast.success('Photo updated');
    } catch (err) {
      setPreview(m()?.photoUrl ?? null);
      setPhotoError(photoErrorText(err instanceof ApiError ? err.status : null));
    } finally {
      setPhotoBusy(false);
    }
  }

  async function save(form: HTMLFormElement) {
    const f = new FormData(form);
    setSaving(true);
    try {
      await updateMe({
        firstName: String(f.get('firstName')).trim(),
        lastName: String(f.get('lastName')).trim(),
        phone: String(f.get('phone')).trim(),
        emergencyContactName: String(f.get('ecName') || '').trim() || undefined,
        emergencyContactPhone: String(f.get('ecPhone') || '').trim() || undefined,
      });
      await loadMe();
      toast.success('Details saved');
    } catch (err) {
      const fields =
        err instanceof ApiError
          ? apiFieldErrors(err.body, {
              firstName: ['firstName', 'first name'],
              lastName: ['lastName', 'last name'],
              phone: ['phone', 'phone number'],
              emergencyContactPhone: ['ecPhone', 'emergency contact phone'],
            })
          : {};
      if (Object.keys(fields).length) v.fail(form, fields);
      else toast.error(err instanceof ApiError ? errorMessage(err) : 'No connection. Try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      class="grid gap-4"
      {...v.formProps}
      onSubmit={(e) => {
        e.preventDefault();
        if (v.validate(e.currentTarget)) void save(e.currentTarget);
      }}
    >
      <PhotoPicker
        previewUrl={preview()}
        busy={photoBusy()}
        error={photoError()}
        showPrivacyNote
        onPick={(f, u) => void pickPhoto(f, u)}
      />
      <div class="grid grid-cols-2 gap-3">
        <TextField form={v} name="firstName" label="First name" value={m()?.firstName} />
        <TextField form={v} name="lastName" label="Last name" value={m()?.lastName} />
      </div>
      <TextField
        form={v}
        name="email"
        label="Email"
        value={m()?.email}
        disabled
        hint="Ask the front desk to change your email."
      />
      <TextField form={v} name="phone" label="Phone" type="tel" value={m()?.phone ?? ''} />
      <TextField
        form={v}
        name="ecName"
        label="Emergency contact name"
        optional
        value={m()?.emergencyContactName ?? ''}
      />
      <TextField
        form={v}
        name="ecPhone"
        label="Emergency contact phone"
        type="tel"
        optional
        value={m()?.emergencyContactPhone ?? ''}
      />
      <Button type="submit" class={bigButton} loading={saving()}>
        Save details
      </Button>
    </form>
  );
}
