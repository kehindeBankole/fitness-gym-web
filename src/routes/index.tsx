import { useNavigate } from '@solidjs/router';
import { createEffect } from 'solid-js';
import { LoadingBlock } from '~/components/app/common';
import { homeFor, me } from '~/lib/session';

export default function Root() {
  const navigate = useNavigate();
  createEffect(
    () => me(),
    (m) => {
      if (m !== undefined) navigate(homeFor(m), { replace: true });
    },
  );
  return (
    <main class="mx-auto max-w-md p-6">
      <LoadingBlock />
    </main>
  );
}
