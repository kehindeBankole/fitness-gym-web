import { createSignal } from 'solid-js';
import { setUnauthorizedHandler } from '~/lib/api';
import { getMe } from '~/lib/data';
import type { Me } from '~/lib/data/types';
import { roleServed } from '~/lib/surface';

const [me, setMe] = createSignal<Me | null | undefined>(undefined);
export { me };

export async function loadMe() {
  setMe(await getMe());
}

export function signedOut() {
  setMe(null);
}

setUnauthorizedHandler(() => {
  setMe(null);
  if (!location.pathname.startsWith('/login')) {
    location.assign(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
  }
});

export const homeFor = (m: Me | null | undefined) =>
  !m || !roleServed(m.user.role)
    ? '/login'
    : m.user.mustChangePassword
      ? '/set-password'
      : m.user.role === 'member'
        ? '/app'
        : m.user.role === 'staff'
          ? '/admin/today'
          : '/admin';
