import type { DurationUnit, MemberStatus, Plan } from '~/lib/data/types';

const LOCALE = 'en-GB';

export const formatDate = (isoDate: string | null | undefined) =>
  isoDate
    ? new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate).toLocaleDateString(LOCALE, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—';

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });

export const formatDateTime = (iso: string) => `${formatDate(iso)}, ${formatTime(iso)}`;

export const formatMoney = (minor: number, currency: string) =>
  new Intl.NumberFormat(currency === 'NGN' ? 'en-NG' : LOCALE, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(minor / 100);

const unitWord: Record<DurationUnit, [string, string]> = {
  day: ['day', 'days'],
  week: ['week', 'weeks'],
  month: ['month', 'months'],
};
export const formatDuration = (p: Pick<Plan, 'durationValue' | 'durationUnit'>) =>
  `${p.durationValue} ${unitWord[p.durationUnit][p.durationValue === 1 ? 0 : 1]}`;

export const statusLabel: Record<MemberStatus, string> = {
  no_plan: 'No plan yet',
  pending: 'Pending approval',
  active: 'Active',
  frozen: 'Frozen',
  expired: 'Expired',
  cancelled: 'Cancelled',
  rejected: 'Not approved',
};

export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const initials = (first: string, last: string) =>
  `${first[0] ?? ''}${last[0] ?? ''}`.toUpperCase();

export const errorMessage = (err: unknown, fallback = 'Something went wrong. Try again.') => {
  const message = (err as { body?: { message?: unknown } } | undefined)?.body?.message;
  if (typeof message === 'string' && message !== 'Unauthorized' && message !== 'Forbidden')
    return message;
  if (Array.isArray(message) && typeof message[0] === 'string')
    return message[0].replace(/^[\w.]+: /, '');
  return fallback;
};
