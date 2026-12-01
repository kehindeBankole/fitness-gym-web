import type { Role } from '~/lib/data/types';

export type Surface = 'member' | 'admin' | 'all';

export const SURFACE: Surface = (import.meta.env.VITE_SURFACE as Surface | undefined) ?? 'all';

export const MEMBER_URL = import.meta.env.VITE_MEMBER_URL ?? '';
export const ADMIN_URL = import.meta.env.VITE_ADMIN_URL ?? '';

const excluded: Record<Surface, string[]> = {
  member: ['/admin'],
  admin: ['/app', '/signup'],
  all: [],
};

export const routeAllowed = (path: string) =>
  !excluded[SURFACE].some((p) => path === p || path.startsWith(`${p}/`));

export const roleServed = (role: Role) =>
  SURFACE === 'all' || (SURFACE === 'member' ? role === 'member' : role !== 'member');
