import { Title } from '@solidjs/meta';
import { useNavigate, useSearchParams } from '@solidjs/router';
import { createMemo, Loading } from 'solid-js';
import { LoadingBlock, PageHeader, Panel } from '~/components/app/common';
import { LocationEditor } from '~/components/app/gym-location';
import { RoleGuard } from '~/components/app/role-guard';
import { getGym } from '~/lib/data';
import { pageTitle } from '~/lib/gym';

export default function DoorCodeLocation() {
  const navigate = useNavigate();
  const [params] = useSearchParams<{ focus: string }>();
  const gym = createMemo(() => getGym());
  const back = () => navigate('/admin/door-code');
  return (
    <RoleGuard roles={['admin']}>
      <Title>{pageTitle('Gym location')}</Title>
      <PageHeader title="Gym location" back={{ href: '/admin/door-code', label: 'Door code' }} />
      <Loading fallback={<LoadingBlock />}>
        <Panel>
          <LocationEditor
            gym={gym()}
            focusName={params.focus === 'name'}
            onCancel={back}
            onSaved={back}
          />
        </Panel>
      </Loading>
    </RoleGuard>
  );
}
