import { Title } from '@solidjs/meta';
import { createMemo, createSignal, For, Loading, refresh, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import {
  EmptyState,
  errorId,
  Field,
  inputClass,
  LoadingBlock,
  MemberAvatar,
  PageHeader,
  Panel,
  selectClass,
} from '~/components/app/common';
import { Button } from '~/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '~/components/ui/dialog';
import { approveMembership, listMembers, listPlans, rejectMembership } from '~/lib/data';
import type { MemberListItem, Plan } from '~/lib/data/types';
import { createDebounced } from '~/lib/debounce';
import { createFormErrors } from '~/lib/form';
import { errorMessage, formatDate, formatDateTime, formatDuration, todayIso } from '~/lib/format';
import { pageTitle } from '~/lib/gym';

export default function Approvals() {
  const pending = createMemo(() => listMembers('', 'pending', 1, 100));
  const plans = createMemo(() => listPlans());
  return (
    <>
      <Title>{pageTitle('Approvals')}</Title>
      <PageHeader
        title="Approvals"
        description="Check each plan request against what was agreed and paid at the desk, then approve or reject."
      />
      <Loading fallback={<LoadingBlock />}>
        <Show
          when={pending().items.length}
          fallback={
            <EmptyState
              title="Nothing waiting"
              body="Plan requests from members and walk-ins appear here."
            />
          }
        >
          <ul class="grid gap-4 lg:grid-cols-2">
            <For each={pending().items}>
              {(m) => (
                <li>
                  <ApprovalCard member={m} plans={plans()} onDone={() => refresh(pending)} />
                </li>
              )}
            </For>
          </ul>
        </Show>
      </Loading>
    </>
  );
}

function ApprovalCard(props: { member: MemberListItem; plans: Plan[]; onDone: () => void }) {
  const ms = () => props.member.membership!;
  const requestedPlanId = () => ms().planId;
  const [planId, setPlanId] = createSignal(() => requestedPlanId());
  const [startsAt, setStartsAt] = createSignal(todayIso());
  const [busy, setBusy] = createSignal(false);
  const [rejecting, setRejecting] = createSignal(false);
  const inputs = createMemo(() => ({ planId: planId(), startsAt: startsAt() }));
  const debounced = createDebounced(inputs, { planId: '', startsAt: '' }, 300);
  const preview = createMemo(() => {
    const d = debounced();
    return d.planId && d.startsAt ? approveMembership(ms().id, d.planId, d.startsAt, true) : null;
  });
  const planChanged = () => planId() !== requestedPlanId();
  const v = createFormErrors({
    planId: [(x) => (x ? null : 'Pick a plan.')],
    startsAt: [(x) => (x ? null : 'Pick a start date.')],
  });
  const planField = () => `plan-${props.member.id}`;
  const startField = () => `start-${props.member.id}`;

  async function approve() {
    setBusy(true);
    try {
      await approveMembership(ms().id, planId(), startsAt());
      toast.success(`${props.member.firstName} approved`);
      props.onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel class="h-full">
      <div class="flex items-center gap-3">
        <MemberAvatar
          firstName={props.member.firstName}
          lastName={props.member.lastName}
          photoUrl={props.member.photoUrl}
          class="size-14"
        />
        <div class="min-w-0 flex-1">
          <a
            href={`/admin/members/${props.member.id}`}
            class="block truncate text-lg font-semibold hover:underline"
          >
            {props.member.firstName} {props.member.lastName}
          </a>
          <p class="truncate text-sm text-muted-foreground">
            {[props.member.phone, props.member.email].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>
      <p class="mt-3 text-xs text-muted-foreground">
        Requested {formatDateTime(ms().requestedAt)} ·{' '}
        <b class="text-foreground">{ms().planName}</b>
      </p>
      <form
        class="mt-4 grid gap-3"
        {...v.formProps}
        onSubmit={(e) => {
          e.preventDefault();
          if (v.validate(e.currentTarget)) void approve();
        }}
      >
        <div class="grid gap-3 sm:grid-cols-2">
          <Field
            label="Plan"
            for={planField()}
            error={v.error('planId')}
            hint={planChanged() ? 'Different from what the member picked.' : undefined}
          >
            <select
              id={planField()}
              name="planId"
              aria-invalid={v.error('planId') ? 'true' : undefined}
              aria-describedby={v.error('planId') ? errorId(planField()) : undefined}
              class={selectClass}
              value={planId()}
              onChange={(e) => setPlanId(e.currentTarget.value)}
            >
              <option value="" disabled>
                Choose a plan
              </option>
              <For each={props.plans}>
                {(p) => (
                  <option value={p.id}>
                    {p.name} · {formatDuration(p)}
                  </option>
                )}
              </For>
            </select>
          </Field>
          <Field label="Starts" for={startField()} error={v.error('startsAt')}>
            <input
              id={startField()}
              name="startsAt"
              type="date"
              value={startsAt()}
              aria-invalid={v.error('startsAt') ? 'true' : undefined}
              aria-describedby={v.error('startsAt') ? errorId(startField()) : undefined}
              onInput={(e) => setStartsAt(e.currentTarget.value)}
              class={inputClass}
            />
          </Field>
        </div>
        <p class="rounded-input bg-muted px-3.5 py-3 text-sm">
          Ends{' '}
          <Show when={preview()} fallback="—">
            {(p) => (
              <Loading fallback="…">
                <b>{formatDate(p().newEndsAt)}</b>
              </Loading>
            )}
          </Show>
        </p>
        <div class="flex gap-2">
          <Button
            type="button"
            variant="outline"
            class="h-12 flex-1 rounded-full"
            onClick={() => setRejecting(true)}
          >
            Reject
          </Button>
          <Button type="submit" class="h-12 flex-1 rounded-full" disabled={busy()}>
            {busy() ? 'Approving…' : 'Approve'}
          </Button>
        </div>
      </form>
      <RejectDialog
        open={rejecting()}
        name={props.member.firstName}
        onOpenChange={setRejecting}
        onReject={async (reason) => {
          try {
            await rejectMembership(ms().id, reason);
          } catch (err) {
            return void toast.error(errorMessage(err));
          }
          toast.success('Plan request rejected');
          setRejecting(false);
          props.onDone();
        }}
      />
    </Panel>
  );
}

function RejectDialog(props: {
  open: boolean;
  name: string;
  onOpenChange: (o: boolean) => void;
  onReject: (reason: string) => Promise<void>;
}) {
  const [reason, setReason] = createSignal('');
  return (
    <Dialog open={props.open} onOpenChange={(o) => props.onOpenChange(o)}>
      <DialogContent>
        <form
          class="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void props.onReject(reason().trim());
          }}
        >
          <DialogHeader>
            <DialogTitle>Reject {props.name}'s plan request?</DialogTitle>
            <DialogDescription>We email this reason to the member.</DialogDescription>
          </DialogHeader>
          <Field label="Reason" for="reject-reason">
            <textarea
              id="reject-reason"
              rows="3"
              required
              placeholder="e.g. We couldn't find a payment for this sign-up."
              value={reason()}
              onInput={(e) => setReason(e.currentTarget.value)}
              class={inputClass + ' h-auto py-3'}
            />
          </Field>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              class="h-12 rounded-full px-6"
              onClick={() => props.onOpenChange(false)}
            >
              Back
            </Button>
            <Button
              type="submit"
              variant="destructive"
              class="h-12 rounded-full px-6"
              disabled={!reason().trim()}
            >
              Reject request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
