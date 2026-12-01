import { Title } from '@solidjs/meta';
import { RoleGuard } from '~/components/app/role-guard';
import { useNavigate, useParams } from '@solidjs/router';
import { createMemo, Loading } from 'solid-js';
import { ApprovalReview } from '~/components/app/approval-review';
import { LoadingBlock, PageHeader } from '~/components/app/common';
import { listPlans } from '~/lib/data';
import { pageTitle } from '~/lib/gym';

function ApprovalContent() {
  const params = useParams<{ id: string }>();
  const navigate = useNavigate();
  const plans = createMemo(() => listPlans());
  return (
    <>
      <Title>{pageTitle('Review request')}</Title>
      <PageHeader title="Review request" back={{ href: '/admin/approvals', label: 'Approvals' }} />
      <Loading fallback={<LoadingBlock />}>
        <ApprovalReview
          memberId={params.id}
          plans={plans()}
          onDone={() => navigate('/admin/approvals')}
        />
      </Loading>
    </>
  );
}

export default function ApprovalPage() {
  return (
    <RoleGuard roles={['admin']}>
      <ApprovalContent />
    </RoleGuard>
  );
}
