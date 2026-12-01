import { Title } from '@solidjs/meta';
import { useNavigate } from '@solidjs/router';
import { createSignal, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import { BackButton, bigButton, Panel, TextField } from '~/components/app/common';
import { Button } from '~/components/ui/button';
import { ApiError } from '~/lib/api';
import { changePassword } from '~/lib/data';
import { errorMessage } from '~/lib/format';
import { apiFieldErrors, createFormErrors, matches, password, required } from '~/lib/form';
import { pageTitle } from '~/lib/gym';

export default function ChangePassword() {
  const navigate = useNavigate();
  const [error, setError] = createSignal<string | null>(null);
  const [busy, setBusy] = createSignal(false);
  const v = createFormErrors({
    current: [required('current password')],
    next: [required('new password'), password],
    repeat: [required('new password again'), matches('next')],
  });

  async function submit(form: HTMLFormElement) {
    if (!v.validate(form)) return;
    const data = new FormData(form);
    setBusy(true);
    setError(null);
    try {
      await changePassword(String(data.get('current')), String(data.get('next')));
      toast.success('Password changed');
      navigate('/app/profile');
    } catch (err) {
      const fields =
        err instanceof ApiError
          ? apiFieldErrors(err.body, {
              currentPassword: ['current', 'current password'],
              newPassword: ['next', 'new password'],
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
      <Title>{pageTitle('Change password')}</Title>
      <div class="mt-2 mb-2 flex items-center gap-3">
        <BackButton href="/app/profile" label="Profile" />
        <h1 class="font-display text-[40px] leading-none font-bold">Change password</h1>
      </div>
      <p class="mb-5 text-muted-foreground">
        You'll stay logged in here. Other devices are logged out.
      </p>
      <Panel>
        <form
          class="grid gap-4"
          {...v.formProps}
          onSubmit={(e) => {
            e.preventDefault();
            void submit(e.currentTarget);
          }}
        >
          <TextField
            form={v}
            name="current"
            label="Current password"
            type="password"
            autocomplete="current-password"
          />
          <TextField
            form={v}
            name="next"
            label="New password"
            type="password"
            autocomplete="new-password"
            hint="At least 8 characters."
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
          <Button type="submit" class={bigButton + ' sm:w-full'} disabled={busy()}>
            {busy() ? 'Saving…' : 'Change password'}
          </Button>
        </form>
      </Panel>
    </>
  );
}
