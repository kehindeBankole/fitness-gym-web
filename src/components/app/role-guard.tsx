import { useNavigate } from '@solidjs/router';
import { createEffect, Show, type ParentProps } from 'solid-js';
import type { Role } from '~/lib/data/types';
import { homeFor, me } from '~/lib/session';
import { LoadingBlock } from './common';

export function RoleGuard(props: ParentProps<{ roles: Role[] }>) {
  const navigate = useNavigate();
  const allowed = () => {
    const m = me();
    return !!m && !m.user.mustChangePassword && props.roles.includes(m.user.role);
  };
  createEffect(
    () => me(),
    (m) => {
      if (m === null)
        navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`, {
          replace: true,
        });
      else if (m && (m.user.mustChangePassword || !props.roles.includes(m.user.role)))
        navigate(homeFor(m), { replace: true });
    },
  );
  return (
    <Show
      when={allowed()}
      fallback={
        <main class="mx-auto max-w-md p-6">
          <LoadingBlock />
        </main>
      }
    >
      {props.children}
    </Show>
  );
}
