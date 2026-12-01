import { createMemo, createSignal, For, Loading, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import {
  EmptyState,
  errorId,
  Field,
  inputClass,
  LoadingBlock,
  MemberAvatar,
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
import { approveMembership, getMember, rejectMembership } from '~/lib/data';
import type { Member, Plan } from '~/lib/data/types';
import { createDebounced } from '~/lib/debounce';
import { errorMessage, formatDate, formatDateTime, formatDuration, todayIso } from '~/lib/format';
import { createFormErrors } from '~/lib/form';

/** Review one plan request: contact details, confirm or change the plan, set the start, approve or reject. */
export function ApprovalReview(props: { memberId: string; plans: Plan[]; onDone: () => void }) {
  const member = createMemo(() => getMember(props.memberId));
  return (
    <Loading
      fallback={
        <Panel>
          <LoadingBlock />
        </Panel>
      }
    >
      <Show
        when={member().status === 'pending' && member().currentMembership}
        fallback={<EmptyState title="Nothing to review" body="This request was already handled." />}
      >
        <ReviewForm member={member()} plans={props.plans} onDone={props.onDone} />
      </Show>
    </Loading>
  );
}

function ReviewForm(props: { member: Member; plans: Plan[]; onDone: () => void }) {
  const ms = () => props.member.currentMembership!;
  const [planId, setPlanId] = createSignal(() => ms().planId);
  const [startsAt, setStartsAt] = createSignal(todayIso());
  const [busy, setBusy] = createSignal(false);
  const [rejecting, setRejecting] = createSignal(false);
  const inputs = createMemo(() => ({ planId: planId(), startsAt: startsAt() }));
  const debounced = createDebounced(inputs, { planId: '', startsAt: '' }, 300);
  const preview = createMemo(() => {
    const d = debounced();
    return d.planId && d.startsAt ? approveMembership(ms().id, d.planId, d.startsAt, true) : null;
  });
  const planChanged = () => planId() !== ms().planId;
  const v = createFormErrors({
    planId: [(x) => (x ? null : 'Pick a plan.')],
    startsAt: [(x) => (x ? null : 'Pick a start date.')],
  });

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

  const m = () => props.member;
  return (
    <Panel>
      <div class="flex items-center gap-3">
        <MemberAvatar
          firstName={m().firstName}
          lastName={m().lastName}
          photoUrl={m().photoUrl}
          class="size-16"
        />
        <div class="min-w-0">
          <a
            href={`/admin/members/${m().id}`}
            class="block text-xl font-semibold hover:underline [overflow-wrap:anywhere]"
          >
            {m().firstName} {m().lastName}
          </a>
          <p class="text-sm text-muted-foreground">{m().memberNo}</p>
        </div>
      </div>
      <dl class="mt-5 grid gap-3 rounded-input bg-muted p-4 text-sm sm:grid-cols-2">
        <div>
          <dt class="text-muted-foreground">Phone</dt>
          <dd class="font-medium">{m().phone ?? '—'}</dd>
        </div>
        <div>
          <dt class="text-muted-foreground">Email</dt>
          <dd class="font-medium break-all">{m().email}</dd>
        </div>
        <div>
          <dt class="text-muted-foreground">Requested</dt>
          <dd class="font-medium">
            {ms().planName} · {formatDateTime(ms().createdAt)}
          </dd>
        </div>
        <div>
          <dt class="text-muted-foreground">Emergency contact</dt>
          <dd class="font-medium">
            {[m().emergencyContactName, m().emergencyContactPhone].filter(Boolean).join(' · ') ||
              '—'}
          </dd>
        </div>
      </dl>
      <form
        class="mt-5 grid gap-4"
        {...v.formProps}
        onSubmit={(e) => {
          e.preventDefault();
          if (v.validate(e.currentTarget)) void approve();
        }}
      >
        <div class="grid gap-3 sm:grid-cols-2">
          <Field
            label="Plan"
            for="review-plan"
            error={v.error('planId')}
            hint={planChanged() ? 'Different from what the member picked.' : undefined}
          >
            <select
              id="review-plan"
              name="planId"
              aria-invalid={v.error('planId') ? 'true' : undefined}
              aria-describedby={v.error('planId') ? errorId('review-plan') : undefined}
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
          <Field label="Starts" for="review-start" error={v.error('startsAt')}>
            <input
              id="review-start"
              name="startsAt"
              type="date"
              value={startsAt()}
              aria-invalid={v.error('startsAt') ? 'true' : undefined}
              aria-describedby={v.error('startsAt') ? errorId('review-start') : undefined}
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
          <Button type="submit" class="h-12 flex-1 rounded-full" loading={busy()}>
            Approve
          </Button>
        </div>
      </form>
      <RejectDialog
        open={rejecting()}
        name={m().firstName}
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
  const [busy, setBusy] = createSignal(false);
  return (
    <Dialog open={props.open} onOpenChange={(o) => props.onOpenChange(o)}>
      <DialogContent>
        <form
          class="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (busy()) return;
            setBusy(true);
            void props.onReject(reason().trim()).finally(() => setBusy(false));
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
              loading={busy()}
            >
              Reject request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
