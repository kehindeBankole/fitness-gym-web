import { createMemo, createSignal, For, Loading, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '~/components/ui/dialog';
import {
  cancelMembership,
  changePlan,
  freezeMembership,
  listPlans,
  unfreezeMembership,
} from '~/lib/data';
import type { CancelReason, Membership } from '~/lib/data/types';
import { createDebounced } from '~/lib/debounce';
import { createFormErrors } from '~/lib/form';
import { errorMessage, formatDate, formatDuration, todayIso } from '~/lib/format';
import { errorId, Field, inputClass, selectClass } from './common';
import {
  attachEvidence,
  PaymentFields,
  paymentErrorText,
  paymentRules,
  readPayment,
} from './payments';

export type MembershipAction = 'freeze' | 'unfreeze' | 'cancel' | 'change-plan';

type Props = {
  action: MembershipAction | null;
  membership: Membership;
  onClose: () => void;
  onDone: () => void;
};

export function MembershipDialogs(props: Props) {
  const open = (a: MembershipAction) => props.action === a;
  const close = (o: boolean) => {
    if (!o) props.onClose();
  };
  return (
    <>
      <Dialog open={open('freeze')} onOpenChange={close}>
        <DialogContent>
          <Show when={open('freeze')}>
            <FreezeForm {...props} />
          </Show>
        </DialogContent>
      </Dialog>
      <Dialog open={open('change-plan')} onOpenChange={close}>
        <DialogContent>
          <Show when={open('change-plan')}>
            <ChangePlanForm {...props} />
          </Show>
        </DialogContent>
      </Dialog>
      <Dialog open={open('cancel')} onOpenChange={close}>
        <DialogContent>
          <Show when={open('cancel')}>
            <CancelForm {...props} />
          </Show>
        </DialogContent>
      </Dialog>
      <Dialog open={open('unfreeze')} onOpenChange={close}>
        <DialogContent>
          <Show when={open('unfreeze')}>
            <Confirm
              title="Resume this membership?"
              body="The paused days are added to the end date, and the member can check in straight away."
              confirm="Resume membership"
              run={() => unfreezeMembership(props.membership.id)}
              success="Membership resumed"
              {...props}
            />
          </Show>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Preview(props: { rows: [string, string][] }) {
  return (
    <dl class="grid grid-cols-2 gap-3 rounded-input bg-muted p-4 text-sm">
      <For each={props.rows}>
        {([k, v]) => (
          <div>
            <dt class="text-muted-foreground">{k}</dt>
            <dd class="font-semibold">{v}</dd>
          </div>
        )}
      </For>
    </dl>
  );
}

function useSubmit(
  run: () => Promise<unknown>,
  success: () => string,
  onDone: () => void,
  describeError: (err: unknown) => string = errorMessage,
) {
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);
  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await run();
      toast.success(success());
      onDone();
    } catch (err) {
      setError(describeError(err));
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, submit };
}

function Footer(props: {
  busy: boolean;
  label: string;
  onClose: () => void;
  destructive?: boolean;
  error?: string | null;
}) {
  return (
    <>
      <Show when={props.error}>
        <p role="alert" class="text-sm text-danger">
          {props.error}
        </p>
      </Show>
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          class="h-12 rounded-full px-6"
          onClick={() => props.onClose()}
        >
          Back
        </Button>
        <Button
          type="submit"
          variant={props.destructive ? 'destructive' : 'default'}
          class="h-12 rounded-full px-6"
          loading={props.busy}
        >
          {props.label}
        </Button>
      </DialogFooter>
    </>
  );
}

const aria = (v: ReturnType<typeof createFormErrors>, name: string, id = name) => ({
  invalid: v.error(name) ? ('true' as const) : undefined,
  describedBy: v.error(name) ? errorId(id) : undefined,
});

function FreezeForm(props: Props) {
  const [until, setUntil] = createSignal('');
  const debounced = createDebounced(until, '', 300);
  const preview = createMemo(() =>
    debounced() > todayIso() ? freezeMembership(props.membership.id, debounced(), true) : null,
  );
  const v = createFormErrors({
    until: [(d) => (d && d > todayIso() ? null : 'Pick a date after today.')],
  });
  const { busy, error, submit } = useSubmit(
    () => freezeMembership(props.membership.id, until()),
    () => 'Membership paused',
    () => props.onDone(),
  );
  return (
    <form
      class="grid gap-4"
      {...v.formProps}
      onSubmit={(e) => {
        e.preventDefault();
        if (v.validate(e.currentTarget)) void submit();
      }}
    >
      <DialogHeader>
        <DialogTitle>Pause membership</DialogTitle>
        <DialogDescription>
          The member can't check in while paused. The paused days are added to the end date.
        </DialogDescription>
      </DialogHeader>
      <Field label="Paused until" for="until" error={v.error('until')}>
        <input
          id="until"
          name="until"
          type="date"
          min={todayIso()}
          aria-invalid={aria(v, 'until').invalid}
          aria-describedby={aria(v, 'until').describedBy}
          onInput={(e) => setUntil(e.currentTarget.value)}
          class={inputClass}
        />
      </Field>
      <Show when={preview()}>
        {(p) => (
          <Loading
            fallback={
              <Preview
                rows={[
                  ['New end date', '…'],
                  ['Days added', '…'],
                ]}
              />
            }
          >
            <Preview
              rows={[
                ['New end date', formatDate(p().newEndsAt)],
                ['Days added', String(p().daysAdded)],
              ]}
            />
          </Loading>
        )}
      </Show>
      <Footer busy={busy()} error={error()} label="Pause membership" onClose={props.onClose} />
    </form>
  );
}

function ChangePlanForm(props: Props) {
  const plans = createMemo(() => listPlans());
  const [planId, setPlanId] = createSignal('');
  const [startsAt, setStartsAt] = createSignal(todayIso());
  const inputs = createMemo(() => ({ planId: planId(), startsAt: startsAt() }));
  const debounced = createDebounced(inputs, { planId: '', startsAt: '' }, 300);
  const preview = createMemo(() => {
    const d = debounced();
    return d.planId && d.startsAt
      ? changePlan(props.membership.id, d.planId, d.startsAt, true)
      : null;
  });
  const v = createFormErrors({
    planId: [(x) => (x ? null : 'Pick a plan.')],
    startsAt: [(x) => (x ? null : 'Pick a start date.')],
    ...paymentRules,
  });
  const [file, setFile] = createSignal<File | null>(null);
  let formEl!: HTMLFormElement;
  const picked = () => plans().find((p) => p.id === planId()) ?? null;
  const { busy, error, submit } = useSubmit(
    async () => {
      const res = await changePlan(
        props.membership.id,
        planId(),
        startsAt(),
        false,
        readPayment(formEl),
      );
      await attachEvidence(res.paymentId, file());
    },
    () => 'Plan changed and payment recorded',
    () => props.onDone(),
    paymentErrorText,
  );
  return (
    <form
      ref={formEl}
      class="grid max-h-[85dvh] gap-4 overflow-y-auto"
      {...v.formProps}
      onSubmit={(e) => {
        e.preventDefault();
        if (v.validate(e.currentTarget)) void submit();
      }}
    >
      <DialogHeader>
        <DialogTitle>Change plan</DialogTitle>
        <DialogDescription>
          Current: {props.membership.planName}. The current period ends the day before the new plan
          starts.
        </DialogDescription>
      </DialogHeader>
      <Field label="New plan" for="planId" error={v.error('planId')}>
        <Loading
          fallback={
            <select class={selectClass} disabled>
              <option>Loading…</option>
            </select>
          }
        >
          <select
            id="planId"
            name="planId"
            class={selectClass}
            aria-invalid={aria(v, 'planId').invalid}
            aria-describedby={aria(v, 'planId').describedBy}
            onChange={(e) => setPlanId(e.currentTarget.value)}
          >
            <option value="">Choose a plan</option>
            <For each={plans()}>
              {(p) => (
                <option value={p.id}>
                  {p.name} · {formatDuration(p)}
                </option>
              )}
            </For>
          </select>
        </Loading>
      </Field>
      <Field label="New plan starts" for="startsAt" error={v.error('startsAt')}>
        <input
          id="startsAt"
          name="startsAt"
          type="date"
          value={startsAt()}
          aria-invalid={aria(v, 'startsAt').invalid}
          aria-describedby={aria(v, 'startsAt').describedBy}
          onInput={(e) => setStartsAt(e.currentTarget.value)}
          class={inputClass}
        />
      </Field>
      <Show when={preview()}>
        {(p) => (
          <Loading
            fallback={
              <Preview
                rows={[
                  ['Current plan ends', '…'],
                  ['New plan ends', '…'],
                ]}
              />
            }
          >
            <Preview
              rows={[
                ['Current plan ends', formatDate(p().currentEndsAt)],
                ['New plan', `${formatDate(p().newStartsAt)} to ${formatDate(p().newEndsAt)}`],
              ]}
            />
          </Loading>
        )}
      </Show>
      <h3 class="pt-2 text-sm font-semibold">Payment for the new plan</h3>
      <Loading>
        <PaymentFields
          form={v}
          amount={picked() ? { minor: picked()!.priceMinor, currency: picked()!.currency } : null}
          file={file()}
          onFile={setFile}
          idPrefix="change"
        />
      </Loading>
      <Footer busy={busy()} error={error()} label="Change plan" onClose={props.onClose} />
    </form>
  );
}

const cancelReasons: { value: CancelReason; label: string }[] = [
  { value: 'moved_away', label: 'Moved away' },
  { value: 'not_using', label: 'Not using the gym' },
  { value: 'health_or_injury', label: 'Health or injury' },
  { value: 'other_gym', label: 'Joined another gym' },
  { value: 'other', label: 'Other' },
];

function CancelForm(props: Props) {
  const [reason, setReason] = createSignal<CancelReason | ''>('');
  const [details, setDetails] = createSignal('');
  const v = createFormErrors({
    reason: [(x) => (x ? null : 'Pick a reason.')],
    details: [(x, all) => (all.reason !== 'other' || x.trim() ? null : 'Add a short reason.')],
  });
  const { busy, error, submit } = useSubmit(
    () =>
      cancelMembership(
        props.membership.id,
        reason() as CancelReason,
        details().trim() || undefined,
      ),
    () => 'Membership cancelled',
    () => props.onDone(),
  );
  return (
    <form
      class="grid gap-4"
      {...v.formProps}
      onSubmit={(e) => {
        e.preventDefault();
        if (v.validate(e.currentTarget)) void submit();
      }}
    >
      <DialogHeader>
        <DialogTitle>Cancel membership?</DialogTitle>
        <DialogDescription>
          It ends today and the member can't check in. History is kept.
        </DialogDescription>
      </DialogHeader>
      <fieldset
        class="grid gap-2"
        aria-invalid={aria(v, 'reason').invalid}
        aria-describedby={aria(v, 'reason').describedBy}
      >
        <legend class="mb-1.5 text-[13px] leading-[18px] font-medium">Reason</legend>
        <For each={cancelReasons}>
          {(r) => (
            <label
              class={[
                'flex h-11 cursor-pointer items-center gap-3 rounded-input px-3.5 ring-1 has-[:checked]:ring-2 has-[:checked]:ring-primary',
                v.error('reason') ? 'ring-2 ring-danger' : 'ring-border',
              ]}
            >
              <input
                type="radio"
                name="reason"
                value={r.value}
                class="size-5 accent-primary"
                onChange={() => setReason(r.value)}
              />
              <span class="text-sm">{r.label}</span>
            </label>
          )}
        </For>
        <Show when={v.error('reason')}>
          <p id={errorId('reason')} class="flex items-center gap-1.5 text-[13px] text-danger">
            <Icon name="alert" class="size-4 shrink-0" />
            {v.error('reason')}
          </p>
        </Show>
      </fieldset>
      <Field
        label="Details"
        for="details"
        optional={reason() !== 'other'}
        error={v.error('details')}
      >
        <textarea
          id="details"
          name="details"
          rows="3"
          aria-invalid={aria(v, 'details').invalid}
          aria-describedby={aria(v, 'details').describedBy}
          onInput={(e) => setDetails(e.currentTarget.value)}
          class={inputClass + ' h-auto py-3'}
        />
      </Field>
      <Footer
        busy={busy()}
        error={error()}
        label="Cancel membership"
        destructive
        onClose={props.onClose}
      />
    </form>
  );
}

function Confirm(
  props: Props & {
    title: string;
    body: string;
    confirm: string;
    run: () => Promise<unknown>;
    success: string;
  },
) {
  const { busy, error, submit } = useSubmit(
    () => props.run(),
    () => props.success,
    () => props.onDone(),
  );
  return (
    <form
      class="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <DialogHeader>
        <DialogTitle>{props.title}</DialogTitle>
        <DialogDescription>{props.body}</DialogDescription>
      </DialogHeader>
      <Footer busy={busy()} error={error()} label={props.confirm} onClose={props.onClose} />
    </form>
  );
}
