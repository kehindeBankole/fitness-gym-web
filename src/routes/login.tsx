import { Title } from '@solidjs/meta';
import { useNavigate, useSearchParams } from '@solidjs/router';
import { createSignal, Show } from 'solid-js';
import { AuthLayout } from '~/components/app/auth-layout';
import { bigButton, errorId, Field, inputClass } from '~/components/app/common';
import { ApiError } from '~/lib/api';
import { createFormErrors, email, required } from '~/lib/form';
import { Button } from '~/components/ui/button';
import { login, logout } from '~/lib/data';
import { errorMessage } from '~/lib/format';
import { pageTitle } from '~/lib/gym';
import { homeFor, loadMe, me } from '~/lib/session';
import { ADMIN_URL, MEMBER_URL, roleServed, SURFACE } from '~/lib/surface';

export default function Login() {
  const navigate = useNavigate();
  const [params] = useSearchParams<{ next: string; email: string }>();
  const [error, setError] = createSignal<string | null>(null);
  const [busy, setBusy] = createSignal(false);
  const [wrongSite, setWrongSite] = createSignal<'member' | 'staff' | null>(null);
  const f = createFormErrors({
    email: [required('email'), email],
    password: [required('password')],
  });
  const [emailDraft, setEmailDraft] = createSignal(() =>
    typeof params.email === 'string' ? params.email : '',
  );
  const invalid = (name: string) => (f.error(name) ? 'true' : undefined);

  async function signIn(form: HTMLFormElement) {
    if (!f.validate(form)) return;
    const data = new FormData(form);
    setBusy(true);
    setError(null);
    try {
      await login(String(data.get('email')).trim(), String(data.get('password')));
      await loadMe();
      const role = me()?.user.role;
      if (role && !roleServed(role)) {
        await logout().catch(() => undefined);
        await loadMe();
        return setWrongSite(role === 'member' ? 'member' : 'staff');
      }
      const next = params.next;
      navigate(typeof next === 'string' && next.startsWith('/') ? next : homeFor(me()), {
        replace: true,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        // invalid_credentials: never say which field is wrong
        f.fail(form, {
          email: ' ',
          password: 'Email or password is wrong. Try again or reset your password.',
        });
      } else if (err instanceof ApiError && err.status === 429) {
        setError('Too many tries. Wait a minute, then try again.');
      } else if (err instanceof ApiError) {
        setError(errorMessage(err));
      } else {
        setError('No connection. Try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Log in"
      subtitle={
        SURFACE === 'admin'
          ? 'Staff dashboard. Log in to manage members and check-ins.'
          : 'Welcome back. Log in to check in and see gym news.'
      }
    >
      <Title>{pageTitle('Log in')}</Title>
      <form
        class="grid gap-4"
        {...f.formProps}
        onSubmit={(e) => {
          e.preventDefault();
          void signIn(e.currentTarget);
        }}
      >
        <Field label="Email" for="email" error={f.error('email')}>
          <input
            id="email"
            name="email"
            type="email"
            autocomplete="email"
            value={emailDraft()}
            onInput={(e) => setEmailDraft(e.currentTarget.value)}
            aria-invalid={invalid('email')}
            aria-describedby={
              f.error('email')
                ? errorId(f.error('email')?.trim() ? 'email' : 'password')
                : undefined
            }
            class={inputClass}
          />
        </Field>
        <Field label="Password" for="password" error={f.error('password')}>
          <input
            id="password"
            name="password"
            type="password"
            autocomplete="current-password"
            aria-invalid={invalid('password')}
            aria-describedby={f.error('password') ? errorId('password') : undefined}
            class={inputClass}
          />
        </Field>
        <a
          href="/forgot-password"
          class="-mt-2 justify-self-start text-sm font-medium underline underline-offset-4"
        >
          Forgot password?
        </a>
        <Show when={wrongSite()}>
          {(who) => (
            <p role="alert" class="rounded-input bg-info/10 px-3.5 py-3 text-sm">
              {who() === 'member'
                ? 'Members use the member app'
                : 'Staff and admins use the staff dashboard'}
              <Show when={who() === 'member' ? MEMBER_URL : ADMIN_URL}>
                {(url) => (
                  <>
                    {': '}
                    <a href={url()} class="font-semibold underline underline-offset-4">
                      {new URL(url()).host}
                    </a>
                  </>
                )}
              </Show>
              .
            </p>
          )}
        </Show>
        <Show when={error()}>
          <p role="alert" class="rounded-input bg-danger/10 px-3.5 py-3 text-sm text-danger">
            {error()}
          </p>
        </Show>
        <Button type="submit" class={bigButton + ' mt-2 sm:w-full'} disabled={busy()}>
          {busy() ? 'Logging in…' : 'Log in'}
        </Button>
      </form>
      <Show when={SURFACE !== 'admin'}>
        <p class="mt-6 text-center text-sm text-muted-foreground">
          New here?{' '}
          <a href="/signup" class="font-semibold text-foreground underline underline-offset-4">
            Create an account
          </a>
        </p>
      </Show>
    </AuthLayout>
  );
}
