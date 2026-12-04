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

const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const todayIso = () => isoDate(new Date());

/** The date `months` months before `now`, clamped to shorter months (31 Mar minus 1 is 28 Feb). */
export const monthsAgoIso = (months: number, now = new Date()) => {
  const d = new Date(now.getFullYear(), now.getMonth() - months, 1);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(now.getDate(), lastDay));
  return isoDate(d);
};

/** "4 Sep – 4 Dec", with years only when the range isn't all in the current year. */
export const formatRange = (from: string, to: string) => {
  const year = String(new Date().getFullYear());
  const sameYear = from.startsWith(year) && to.startsWith(year);
  const fmt = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString(LOCALE, {
      day: 'numeric',
      month: 'short',
      ...(sameYear ? {} : { year: 'numeric' }),
    });
  return from === to ? fmt(from) : `${fmt(from)} – ${fmt(to)}`;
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
