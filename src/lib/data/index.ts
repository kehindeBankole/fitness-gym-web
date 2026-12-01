import { api, apiBlob, getToken, json, patch, setToken } from '~/lib/api';
import type { CheckInResponse } from '~/lib/check-in/types';
import * as mock from '~/lib/mock/db';
import type {
  Announcement,
  CancelReason,
  CheckInItem,
  Gym,
  ManualReason,
  Me,
  Member,
  MemberFilter,
  MemberListItem,
  Note,
  Page,
  Plan,
  PlanInput,
  StatusCounts,
  User,
} from './types';

const qs = (params: Record<string, string | number | boolean | undefined | null>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params))
    if (v !== undefined && v !== null && v !== '') s.set(k, String(v));
  const out = s.toString();
  return out ? `?${out}` : '';
};

export const getMe = async (): Promise<Me | null> => {
  if (!getToken()) return null;
  try {
    return await api<Me>('/me');
  } catch {
    return null;
  }
};

type AuthResult = { user: User; token: string; expiresAt: string };

export const login = async (email: string, password: string) => {
  const res = await api<AuthResult>('/auth/login', json({ email, password }));
  setToken(res.token);
  return res;
};

export const logout = async () => {
  try {
    await api<void>('/auth/logout', { method: 'POST' });
  } finally {
    setToken(null);
  }
};

export type SignupInput = {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string;
  consent: true;
};
export const signup = async (input: SignupInput) => {
  const res = await api<AuthResult>('/auth/signup', json(input));
  setToken(res.token);
  return res;
};

export type ProfilePatch = Partial<
  Pick<
    Member,
    'firstName' | 'lastName' | 'phone' | 'dob' | 'emergencyContactName' | 'emergencyContactPhone'
  >
> & { email?: string };

const compact = (p: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(p).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  );

export const updateMe = (p: ProfilePatch) => api<Member>('/me', patch(compact(p)));

export const changePassword = (currentPassword: string, newPassword: string) =>
  api<void>('/me/password', json({ currentPassword, newPassword }));

export const requestMembership = (planId: string) =>
  api<Member>('/me/membership-request', json({ planId }));

const photoForm = (file: File) => {
  const f = new FormData();
  f.append('photo', file);
  return { method: 'POST', body: f } satisfies RequestInit;
};
export const uploadMyPhoto = (file: File) =>
  api<{ photoUrl: string }>('/me/photo', photoForm(file));
export const uploadMemberPhoto = (memberId: string, file: File) =>
  api<{ photoUrl: string }>(`/members/${memberId}/photo`, photoForm(file));

export const myCheckIns = (page = 1, pageSize = 30) =>
  api<
    Page<{ id: string; at: string; source: 'door' | 'manual' }> & {
      stats: { visitsThisMonth: number; totalVisits: number };
    }
  >(`/me/check-ins${qs({ page, pageSize })}`);

export const ACCOUNT_DATA_ROUTES_READY = false;

export const listPlans = (includeArchived = false) =>
  api<Plan[]>(`/plans${qs({ includeArchived: includeArchived || undefined })}`);

export const savePlan = (input: PlanInput & { id?: string }) => {
  const { id, ...body } = input;
  return id ? api<Plan>(`/plans/${id}`, patch(body)) : api<Plan>('/plans', json(body));
};

export const postCheckIn = (body: {
  doorCode: string;
  lat: number;
  lng: number;
  accuracyM: number;
}) => api<CheckInResponse>('/check-ins', json(body));

export const manualCheckIn = (memberId: string, manualReason: ManualReason, manualNote?: string) =>
  api<CheckInResponse>('/check-ins/manual', json({ memberId, manualReason, manualNote }));

export const listCheckIns = (q: {
  date?: 'today' | string;
  since?: string;
  memberId?: string;
  pageSize?: number;
}) => api<Page<CheckInItem>>(`/check-ins${qs({ ...q, pageSize: q.pageSize ?? 200 })}`);

export const listMembers = (q: string, status: MemberFilter, page = 1, pageSize = 25) =>
  api<Page<MemberListItem>>(
    `/members${qs({ q: q.trim(), status: status === 'all' ? undefined : status, page, pageSize })}`,
  );

export const statusCounts = () => api<StatusCounts>('/members/status-counts');

export const getMember = (id: string) => api<Member>(`/members/${id}`);

export const updateMember = (id: string, p: ProfilePatch) =>
  api<Member>(`/members/${id}`, patch(compact(p)));

export type WalkInInput = {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  planId?: string;
};
export const createWalkIn = (input: WalkInInput) => api<Member>('/members', json(compact(input)));

export const listNotes = (memberId: string) => api<Note[]>(`/members/${memberId}/notes`);
export const addNote = (memberId: string, body: string) =>
  api<unknown>(`/members/${memberId}/notes`, json({ body }));

const dry = (dryRun: boolean) => (dryRun ? '?dryRun=true' : '');

export function approveMembership(
  id: string,
  planId: string,
  startsAt: string,
  dryRun: true,
): Promise<{ newStartsAt: string; newEndsAt: string }>;
export function approveMembership(
  id: string,
  planId: string,
  startsAt: string,
  dryRun?: false,
): Promise<unknown>;
export function approveMembership(
  id: string,
  planId: string,
  startsAt: string,
  dryRun = false,
): Promise<unknown> {
  return api(`/memberships/${id}/approve${dry(dryRun)}`, json({ planId, startsAt }));
}

export const rejectMembership = (id: string, reason: string) =>
  api(`/memberships/${id}/reject`, json({ reason }));

export function freezeMembership(
  id: string,
  until: string,
  dryRun: true,
): Promise<{ newEndsAt: string; daysAdded: number }>;
export function freezeMembership(id: string, until: string, dryRun?: false): Promise<unknown>;
export function freezeMembership(id: string, until: string, dryRun = false): Promise<unknown> {
  return api(`/memberships/${id}/freeze${dry(dryRun)}`, json({ until }));
}

export const unfreezeMembership = (id: string) =>
  api(`/memberships/${id}/unfreeze`, { method: 'POST' });

export const cancelMembership = (id: string, reason: CancelReason, details?: string) =>
  api(`/memberships/${id}/cancel`, json(compact({ reason, details })));

export function changePlan(
  id: string,
  planId: string,
  startsAt: string,
  dryRun: true,
): Promise<{ currentEndsAt: string; newStartsAt: string; newEndsAt: string }>;
export function changePlan(
  id: string,
  planId: string,
  startsAt: string,
  dryRun?: false,
): Promise<unknown>;
export function changePlan(
  id: string,
  planId: string,
  startsAt: string,
  dryRun = false,
): Promise<unknown> {
  return api(`/memberships/${id}/change-plan${dry(dryRun)}`, json({ planId, startsAt }));
}

export const getGym = () => api<Gym>('/gym');
export const updateGym = (p: { lat: number; lng: number; radiusM: number }) =>
  api<Gym>('/gym', patch(p));
export const rotateDoorCode = () =>
  api<Gym['doorCode']>('/gym/door-code/rotate', { method: 'POST' });
export const doorCodeSvg = () => apiBlob('/gym/door-code?format=svg');

const wait = <T>(v: T) => new Promise<T>((r) => setTimeout(() => r(structuredClone(v)), 200));

export const listAnnouncements = (all = false): Promise<Announcement[]> =>
  wait(
    mock.announcements
      .filter((a) => all || a.status === 'published')
      .sort(
        (a, b) =>
          Number(b.pinned) - Number(a.pinned) ||
          (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''),
      ),
  );

export const getAnnouncement = async (id: string): Promise<Announcement> => {
  const a = mock.announcements.find((x) => x.id === id);
  if (!a) throw new Error('Not found');
  return wait(a);
};

export async function saveAnnouncement(
  input: Omit<Announcement, 'id' | 'publishedAt' | 'authorName'> & { id?: string },
) {
  const publishedAt = input.status === 'published' ? new Date().toISOString() : null;
  if (input.id) {
    const a = mock.announcements.find((x) => x.id === input.id)!;
    Object.assign(a, input, { publishedAt: a.publishedAt ?? publishedAt });
    return wait(a);
  }
  const a: Announcement = { ...input, id: `a${Date.now()}`, publishedAt, authorName: 'Admin' };
  mock.announcements.unshift(a);
  return wait(a);
}

export async function deleteAnnouncement(id: string) {
  const i = mock.announcements.findIndex((a) => a.id === id);
  if (i >= 0) mock.announcements.splice(i, 1);
  return wait(undefined);
}
