import { Title } from '@solidjs/meta';
import { useNavigate } from '@solidjs/router';
import { createSignal, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import { AuthLayout } from '~/components/app/auth-layout';
import { bigButton, errorId, TextField } from '~/components/app/common';
import { Icon } from '~/components/icons';
import { apiFieldErrors, createFormErrors, email, password, phone, required } from '~/lib/form';
import { PHOTO_MAX_BYTES, PhotoPicker, photoErrorText } from '~/components/app/photo-picker';
import { Button } from '~/components/ui/button';
import { ApiError } from '~/lib/api';
import { signup, uploadMyPhoto } from '~/lib/data';
import { errorMessage } from '~/lib/format';
import { GYM_NAME, pageTitle } from '~/lib/gym';
import { loadMe } from '~/lib/session';

export default function Signup() {
  const navigate = useNavigate();
  const [photo, setPhoto] = createSignal<{ file: File; url: string } | null>(null);
  const [photoError, setPhotoError] = createSignal<string | null>(null);
  const [error, setError] = createSignal<string | null>(null);
  const [busy, setBusy] = createSignal(false);
  const [emailValue, setEmailValue] = createSignal('');
  const f = createFormErrors({
    firstName: [required('first name')],
    lastName: [required('last name')],
    phone: [required('phone number'), phone],
    email: [required('email'), email],
    password: [required('password'), password],
    consent: [(v) => (v ? null : 'Tick the box to agree before you join.')],
  });

  async function submit(form: HTMLFormElement) {
    if (!f.validate(form)) return;
    const data = new FormData(form);
    setEmailValue(String(data.get('email')).trim());
    setBusy(true);
    setError(null);
    try {
      await signup({
        email: String(data.get('email')).trim(),
        password: String(data.get('password')),
        firstName: String(data.get('firstName')).trim(),
        lastName: String(data.get('lastName')).trim(),
        phone: String(data.get('phone')).trim(),
        consent: true,
      });
    } catch (err) {
      setBusy(false);
      if (err instanceof ApiError && (err.status === 400 || err.status === 409)) {
        const fields = apiFieldErrors(err.body, {
          email: ['email', 'email'],
          password: ['password', 'password'],
          phone: ['phone', 'phone number'],
          firstName: ['firstName', 'first name'],
          lastName: ['lastName', 'last name'],
          consent: ['consent', 'consent'],
        });
        if (Object.keys(fields).length) return f.fail(form, fields);
      }
      return setError(err instanceof ApiError ? errorMessage(err) : 'No connection. Try again.');
    }
    const p = photo();
    if (p) {
      try {
        await uploadMyPhoto(p.file);
      } catch (err) {
        toast.error(
          `${photoErrorText(err instanceof ApiError ? err.status : null)} You can add it in Profile.`,
        );
      }
    }
    await loadMe();
    setBusy(false);
    navigate('/app', { replace: true });
  }

  return (
    <AuthLayout title="Join the gym" subtitle="Create your account. You'll pick your plan next.">
      <Title>{pageTitle('Sign up')}</Title>
      <form
        class="grid gap-4"
        {...f.formProps}
        onSubmit={(e) => {
          e.preventDefault();
          void submit(e.currentTarget);
        }}
      >
        <PhotoPicker
          previewUrl={photo()?.url ?? null}
          error={photoError()}
          showPrivacyNote
          onPick={(file, url) => {
            if (file.size > PHOTO_MAX_BYTES) return setPhotoError(photoErrorText(413));
            setPhotoError(null);
            setPhoto({ file, url });
          }}
        />
        <div class="grid grid-cols-2 gap-3">
          <TextField form={f} name="firstName" label="First name" autocomplete="given-name" />
          <TextField form={f} name="lastName" label="Last name" autocomplete="family-name" />
        </div>
        <TextField form={f} name="phone" label="Phone" type="tel" autocomplete="tel" />
        <TextField
          form={f}
          name="email"
          label="Email"
          type="email"
          autocomplete="email"
          errorAction={
            <Show when={f.error('email')?.startsWith('This email already')}>
              <a
                href={`/login?email=${encodeURIComponent(emailValue())}`}
                class="font-semibold underline underline-offset-2"
              >
                Log in instead.
              </a>
            </Show>
          }
        />
        <TextField
          form={f}
          name="password"
          label="Password"
          type="password"
          autocomplete="new-password"
          hint="At least 8 characters."
        />
        <div class="grid gap-1.5">
          <label class="flex items-start gap-3 text-sm">
            <span data-field class="shrink-0">
              <input
                type="checkbox"
                name="consent"
                aria-invalid={f.error('consent') ? 'true' : undefined}
                aria-describedby={f.error('consent') ? errorId('consent') : undefined}
                class="mt-0.5 size-5 rounded accent-primary aria-invalid:outline-2 aria-invalid:outline-offset-0 aria-invalid:outline-danger"
              />
            </span>
            <span>
              I agree that {GYM_NAME} stores my details and check-ins to run my membership. I can
              download or delete my data at any time.
            </span>
          </label>
          <Show when={f.error('consent')}>
            <p id={errorId('consent')} class="flex items-center gap-1.5 text-[13px] text-danger">
              <Icon name="alert" class="size-4 shrink-0" />
              {f.error('consent')}
            </p>
          </Show>
        </div>
        <Show when={error()}>
          <p role="alert" class="rounded-input bg-danger/10 px-3.5 py-3 text-sm text-danger">
            {error()}
          </p>
        </Show>
        <Button type="submit" class={bigButton + ' mt-2 sm:w-full'} disabled={busy()}>
          {busy() ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
      <p class="mt-6 text-center text-sm text-muted-foreground">
        Already a member?{' '}
        <a href="/login" class="font-semibold text-foreground underline underline-offset-4">
          Log in
        </a>
      </p>
    </AuthLayout>
  );
}
