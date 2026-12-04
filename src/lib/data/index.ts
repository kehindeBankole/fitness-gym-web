import { api, apiBlob, getToken, json, patch, setToken } from '~/lib/api';
import type { CheckInResponse } from '~/lib/check-in/types';
import type {
  MyPayment,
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
  Payment,
  PaymentInput,
  PaymentMethod,
  PaymentPage,
  Plan,
  PlanInput,
  StaffMember,
  StaffRole,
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

export const listMyPayments = () => api<MyPayment[]>('/me/payments');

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
  dryRun: false,
  payment: PaymentInput,
): Promise<{ paymentId: string }>;
export function changePlan(
  id: string,
  planId: string,
  startsAt: string,
  dryRun = false,
  payment?: PaymentInput,
): Promise<unknown> {
  return api(
    `/memberships/${id}/change-plan${dry(dryRun)}`,
    json(dryRun ? { planId, startsAt } : { planId, startsAt, payment: compact(payment ?? {}) }),
  );
}

export const recordPayment = (membershipId: string, input: PaymentInput) =>
  api<Payment>(`/memberships/${membershipId}/payment`, json(compact(input)));

export function uploadPaymentEvidence(paymentId: string, file: File) {
  const body = new FormData();
  body.append('evidence', file);
  return api<Payment>(`/payments/${paymentId}/evidence`, { method: 'POST', body });
}

export const getPayment = (id: string) => api<Payment>(`/payments/${id}`);

export const voidPayment = (id: string, reason: string) =>
  api<Payment>(`/payments/${id}/void`, json({ reason }));

export function listPayments(q: {
  from?: string;
  to?: string;
  method?: PaymentMethod;
  memberId?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v != null && v !== '') params.set(k, String(v));
  return api<PaymentPage>(`/payments?${params}`);
}

export const getGym = () => api<Gym>('/gym');
export const updateGym = (p: { lat: number; lng: number; locationName: string; radiusM: number }) =>
  api<Gym>('/gym', patch(p));
export type PlaceResult = { name: string; address: string; lat: number; lng: number };
export const searchPlaces = (
  q: string,
  near?: { lat: number; lng: number },
  signal?: AbortSignal,
) => {
  const params = new URLSearchParams({ q });
  if (near) {
    params.set('lat', String(near.lat));
    params.set('lng', String(near.lng));
  }
  return api<PlaceResult[]>(`/gym/places?${params}`, { signal });
};
export const reversePlace = (lat: number, lng: number) =>
  api<PlaceResult | null>(
    `/gym/places/reverse?${new URLSearchParams({ lat: String(lat), lng: String(lng) })}`,
  );
export const resetGymLocation = () => api<Gym>('/gym/location', { method: 'DELETE' });
export const rotateDoorCode = () =>
  api<Gym['doorCode']>('/gym/door-code/rotate', { method: 'POST' });
export const doorCodeSvg = () => apiBlob('/gym/door-code?format=svg');

export const listStaff = () => api<StaffMember[]>('/staff');
export const createStaff = (input: {
  firstName: string;
  lastName: string;
  email: string;
  role: StaffRole;
}) => api<{ staff: StaffMember; temporaryPassword: string }>('/staff', json(input));
export const setStaffRole = (id: string, role: StaffRole) =>
  api<StaffMember>(`/staff/${id}/role`, patch({ role }));
export const resetStaffPassword = (id: string) =>
  api<{ temporaryPassword: string }>(`/staff/${id}/reset-password`, { method: 'POST' });
export const deactivateStaff = (id: string) =>
  api<unknown>(`/staff/${id}/deactivate`, { method: 'POST' });
export const reactivateStaff = (id: string) =>
  api<unknown>(`/staff/${id}/reactivate`, { method: 'POST' });

export const ANNOUNCEMENTS_READY = false;

const notReady = () => Promise.reject(new Error('Announcements are not available yet.'));

export const listAnnouncements = async (_all = false): Promise<Announcement[]> => [];

export const getAnnouncement = (_id: string): Promise<Announcement> => notReady();

export const saveAnnouncement = (
  _input: Omit<Announcement, 'id' | 'publishedAt' | 'authorName'> & { id?: string },
): Promise<Announcement> => notReady();

export const deleteAnnouncement = (_id: string): Promise<void> => notReady();
