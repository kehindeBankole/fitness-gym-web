import { Show } from 'solid-js';
import type { CheckInItem, MemberCheckIn } from '~/lib/data/types';
import { formatDateTime, formatTime } from '~/lib/format';
import { cn } from '~/lib/utils';
import { MemberAvatar } from './common';

export const reasonLabel: Record<string, string> = {
  membership_expired: 'Membership expired',
  membership_cancelled: 'Membership cancelled',
  membership_rejected: 'Plan not approved',
  membership_pending: 'Not approved yet',
  membership_frozen: 'Membership frozen',
  no_membership: 'No plan yet',
  invalid_code: 'Old or wrong door code',
  too_far: 'Not at the gym',
  location_unreliable: 'Location not accurate',
};

export const manualLabel: Record<string, string> = {
  no_signal: 'No signal',
  phone_unavailable: 'No phone',
  app_problem: 'App problem',
  other: 'Other',
};

const resultTone = {
  granted: 'bg-success/12 text-success',
  duplicate: 'bg-info/12 text-info',
  denied: 'bg-danger/12 text-danger',
  invalid: 'bg-warning/20 text-on-warning',
} as const;

const resultText = {
  granted: 'In',
  duplicate: 'Again',
  denied: 'Refused',
  invalid: 'Invalid',
} as const;

const isItem = (r: MemberCheckIn | CheckInItem): r is CheckInItem => 'member' in r;

export function CheckInRowItem(props: { row: MemberCheckIn | CheckInItem; showDate?: boolean }) {
  const r = () => props.row;
  const who = () => {
    const row = r();
    return isItem(row) ? row.member : null;
  };
  const detail = () => {
    const row = r();
    if (row.reason) {
      const base = reasonLabel[row.reason] ?? row.reason;
      return row.reason === 'too_far' && row.distanceM != null
        ? `${base} · ${row.distanceM} m away`
        : base;
    }
    if (row.source === 'manual') {
      const by = row.checkedInBy ? ` by ${row.checkedInBy}` : '';
      return `At the desk${by} · ${manualLabel[row.manualReason ?? 'other']}`;
    }
    return 'Door';
  };
  return (
    <li class="flex items-center gap-3 py-3">
      <Show when={who()}>
        {(m) => (
          <MemberAvatar firstName={m().firstName} lastName={m().lastName} photoUrl={m().photoUrl} />
        )}
      </Show>
      <div class="min-w-0 flex-1">
        <Show when={who()}>
          {(m) => (
            <a
              href={`/admin/members/${m().id}`}
              title={`${m().firstName} ${m().lastName}`}
              class="block truncate font-medium hover:underline"
            >
              {m().firstName} {m().lastName}
            </a>
          )}
        </Show>
        <p class="truncate text-sm text-muted-foreground">{detail()}</p>
      </div>
      <div class="grid justify-items-end gap-1">
        <span
          class={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', resultTone[r().result])}
        >
          {resultText[r().result]}
        </span>
        <time class="text-xs text-muted-foreground tabular-nums" datetime={r().at}>
          {props.showDate ? formatDateTime(r().at) : formatTime(r().at)}
        </time>
      </div>
    </li>
  );
}
