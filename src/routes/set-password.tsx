import { Title } from '@solidjs/meta';
import { useNavigate } from '@solidjs/router';
import { createEffect, createSignal, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import { bigButton, LoadingBlock, TextField } from '~/components/app/common';
import { Button } from '~/components/ui/button';
import { ApiError } from '~/lib/api';
import { changePassword, logout } from '~/lib/data';
import { errorMessage } from '~/lib/format';
import { forgetOneTimePassword, oneTimePassword } from '~/lib/first-login';
import { apiFieldErrors, createFormErrors, matches, password, required } from '~/lib/form';
import { GYM_NAME, pageTitle } from '~/lib/gym';
import { homeFor, loadMe, me, signedOut } from '~/lib/session';

const sameCode = (a: string, b: string) => {
  const norm = (v: string) => v.replace(/[\s-]/g, '').toUpperCase();
  return norm(a) === norm(b);
};

/** First sign-in with a one-time password: nothing else is reachable until this is done. */
export default function SetPassword() {
  const navigate = useNavigate();
  const [error, setError] = createSignal<string | null>(null);
  const [busy, setBusy] = createSignal(false);
  const known = oneTimePassword();
  const v = createFormErrors({
    ...(known ? {} : { current: [required('one-time password')] }),
    next: [
      required('new password'),
      password,
      (x, all) =>
        x && sameCode(x, known ?? all.current ?? '') ? "Don't reuse the one-time password." : null,
    ],
    repeat: [required('new password again'), matches('next')],
  });

  createEffect(
    () => me(),
    (m) => {
      if (m === null) navigate('/login', { replace: true });
      else if (m && !m.user.mustChangePassword) navigate(homeFor(m), { replace: true });
    },
  );

  async function submit(form: HTMLFormElement) {
    if (!v.validate(form)) return;
    const data = new FormData(form);
    setBusy(true);
    setError(null);
    try {
      await changePassword(known ?? String(data.get('current')), String(data.get('next')));
      forgetOneTimePassword();
      await loadMe();
      toast.success('Password set');
      navigate(homeFor(me()), { replace: true });
    } catch (err) {
      const fields =
        err instanceof ApiError
          ? apiFieldErrors(err.body, {
              currentPassword: ['current', 'one-time password'],
              newPassword: ['next', 'new password'],
            })
          : {};
      if (Object.keys(fields).length && !known) v.fail(form, fields);
      else setError(err instanceof ApiError ? errorMessage(err) : 'No connection. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await logout().catch(() => undefined);
    forgetOneTimePassword();
    signedOut();
    navigate('/login', { replace: true });
  }

  return (
    <main class="flex min-h-dvh flex-col px-4 pt-10 pb-8 lg:items-center lg:justify-center lg:py-12">
      <Title>{pageTitle('Set your password')}</Title>
      <Show when={me()?.user.mustChangePassword} fallback={<LoadingBlock />}>
        <div class="mx-auto w-full max-w-md lg:rounded-[24px] lg:bg-card lg:p-8 lg:ring-1 lg:ring-foreground/5">
          <div class="mb-8 flex items-center gap-2">
            <span class="inline-flex size-9 items-center justify-center rounded-full bg-lime font-display text-lg font-bold text-primary">
              FG
            </span>
            <span class="font-display text-xl font-bold tracking-wide uppercase">{GYM_NAME}</span>
          </div>
          <h1 class="font-display text-[40px] leading-none font-bold">Set your password</h1>
          <p class="mt-2 mb-6 text-muted-foreground">
            You signed in with a one-time password. Choose your own to continue.
          </p>
          <form
            class="grid gap-4"
            {...v.formProps}
            onSubmit={(e) => {
              e.preventDefault();
              void submit(e.currentTarget);
            }}
          >
            <Show when={!known}>
              <TextField
                form={v}
                name="current"
                label="One-time password"
                type="password"
                autocomplete="current-password"
              />
            </Show>
            <TextField
              form={v}
              name="next"
              label="New password"
              type="password"
              autocomplete="new-password"
              hint="At least 8 characters. Don't reuse the one-time password."
            />
            <TextField
              form={v}
              name="repeat"
              label="Repeat new password"
              type="password"
              autocomplete="new-password"
            />
            <Show when={error()}>
              <p role="alert" class="rounded-input bg-danger/10 px-3.5 py-3 text-sm text-danger">
                {error()}
              </p>
            </Show>
            <Button type="submit" class={bigButton + ' mt-2 sm:w-full'} disabled={busy()}>
              {busy() ? 'Saving…' : 'Save and continue'}
            </Button>
          </form>
          <p class="mt-6 text-center text-sm text-muted-foreground">
            Not you?{' '}
            <button
              class="font-semibold text-foreground underline underline-offset-4"
              onClick={() => void signOut()}
            >
              Log out
            </button>
          </p>
        </div>
      </Show>
    </main>
  );
}
