import { Title } from '@solidjs/meta';
import { RoleGuard } from '~/components/app/role-guard';
import { useNavigate, useParams } from '@solidjs/router';
import { createMemo, Loading, Show } from 'solid-js';
import { EmptyState, LoadingBlock, PageHeader, Panel } from '~/components/app/common';
import { PlanForm } from '~/components/app/plan-form';
import { listPlans } from '~/lib/data';
import type { Plan } from '~/lib/data/types';
import { pageTitle } from '~/lib/gym';

function PlanContent() {
  const params = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = () => params.id === 'new';
  const plan = createMemo(async (): Promise<Plan | null | undefined> =>
    isNew() ? null : (await listPlans(true)).find((p) => p.id === params.id),
  );
  const back = () => navigate('/admin/plans');
  return (
    <>
      <Title>{pageTitle(isNew() ? 'Add plan' : 'Edit plan')}</Title>
      <PageHeader
        title={isNew() ? 'Add plan' : 'Edit plan'}
        description="Changes don't affect existing memberships."
        back={{ href: '/admin/plans', label: 'Plans' }}
      />
      <Loading fallback={<LoadingBlock />}>
        <Show when={plan() !== undefined} fallback={<EmptyState title="Plan not found" />}>
          <Panel class="mx-auto max-w-xl">
            <PlanForm plan={plan() ?? null} variant="page" onCancel={back} onSaved={back} />
          </Panel>
        </Show>
      </Loading>
    </>
  );
}

export default function PlanPage() {
  return (
    <RoleGuard roles={['admin']}>
      <PlanContent />
    </RoleGuard>
  );
}
