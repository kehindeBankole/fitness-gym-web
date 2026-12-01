import { Title } from '@solidjs/meta';
import { useNavigate } from '@solidjs/router';
import { createSignal, Show } from 'solid-js';
import { PageHeader, Panel } from '~/components/app/common';
import { OneTimePassword } from '~/components/app/one-time-password';
import { RoleGuard } from '~/components/app/role-guard';
import { StaffForm } from '~/components/app/staff-form';
import type { StaffMember } from '~/lib/data/types';
import { pageTitle } from '~/lib/gym';

function AddStaffPage() {
  const navigate = useNavigate();
  const [created, setCreated] = createSignal<{ staff: StaffMember; password: string } | null>(null);
  const done = () => navigate('/admin/staff', { replace: true });
  return (
    <>
      <Title>{pageTitle('Add staff')}</Title>
      <Show
        when={created()}
        fallback={
          <>
            <PageHeader
              title="Add staff"
              description="They'll get a one-time password to sign in with."
              back={{ href: '/admin/staff', label: 'Staff' }}
            />
            <Panel class="mx-auto max-w-xl">
              <StaffForm
                variant="page"
                onCancel={done}
                onCreated={(staff, password) => setCreated({ staff, password })}
              />
            </Panel>
          </>
        }
      >
        {(c) => (
          <Panel class="mx-auto mt-4 max-w-xl">
            <OneTimePassword
              kind="created"
              name={`${c().staff.firstName} ${c().staff.lastName}`}
              firstName={c().staff.firstName}
              password={c().password}
              onDone={done}
            />
          </Panel>
        )}
      </Show>
    </>
  );
}

export default function AddStaff() {
  return (
    <RoleGuard roles={['admin']}>
      <AddStaffPage />
    </RoleGuard>
  );
}
