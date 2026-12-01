import { Title } from '@solidjs/meta';
import { useNavigate, useParams } from '@solidjs/router';
import { createMemo, createSignal, Loading, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import { bigButton, EmptyState, LoadingBlock, PageHeader, Panel } from '~/components/app/common';
import { OneTimePassword } from '~/components/app/one-time-password';
import { RoleGuard } from '~/components/app/role-guard';
import { Button } from '~/components/ui/button';
import { listStaff, resetStaffPassword } from '~/lib/data';
import { errorMessage } from '~/lib/format';
import { pageTitle } from '~/lib/gym';

function ResetPasswordPage() {
  const params = useParams<{ id: string }>();
  const navigate = useNavigate();
  const person = createMemo(
    async () => (await listStaff()).find((s) => s.id === params.id) ?? null,
  );
  const [password, setPassword] = createSignal<string | null>(null);
  const [busy, setBusy] = createSignal(false);
  const done = () => navigate('/admin/staff', { replace: true });

  return (
    <>
      <Title>{pageTitle('Reset password')}</Title>
      <Loading fallback={<LoadingBlock />}>
        <Show when={person()} fallback={<EmptyState title="Staff member not found" />}>
          {(p) => (
            <Show
              when={password()}
              fallback={
                <>
                  <PageHeader
                    title="Reset password"
                    back={{ href: '/admin/staff', label: 'Staff' }}
                  />
                  <Panel class="mx-auto max-w-xl">
                    <p class="text-lg font-semibold">
                      Reset {p().firstName} {p().lastName}'s password?
                    </p>
                    <p class="mt-1 text-muted-foreground">
                      We'll make a one-time password. Their old password stops working, and they're
                      signed out everywhere.
                    </p>
                    <Button
                      class={bigButton + ' mt-6 sm:w-full'}
                      disabled={busy()}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          setPassword((await resetStaffPassword(p().id)).temporaryPassword);
                        } catch (err) {
                          toast.error(errorMessage(err));
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      {busy() ? 'Resetting…' : 'Reset password'}
                    </Button>
                  </Panel>
                </>
              }
            >
              {(pw) => (
                <Panel class="mx-auto mt-4 max-w-xl">
                  <OneTimePassword
                    kind="reset"
                    name={`${p().firstName} ${p().lastName}`}
                    firstName={p().firstName}
                    password={pw()}
                    onDone={done}
                  />
                </Panel>
              )}
            </Show>
          )}
        </Show>
      </Loading>
    </>
  );
}

export default function ResetPassword() {
  return (
    <RoleGuard roles={['admin']}>
      <ResetPasswordPage />
    </RoleGuard>
  );
}
