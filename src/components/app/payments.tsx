import { createSignal, For, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import { errorId, Field, inputClass } from '~/components/app/common';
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
import { ApiError } from '~/lib/api';
import { recordPayment, uploadPaymentEvidence, voidPayment } from '~/lib/data';
import type { Payment, PaymentInput, PaymentMethod } from '~/lib/data/types';
import { errorMessage, formatDate, formatDateTime, formatMoney, todayIso } from '~/lib/format';
import { createFormErrors, type Rule } from '~/lib/form';
import { cn } from '~/lib/utils';

export const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'transfer', label: 'Transfer' },
  { value: 'pos', label: 'POS' },
];
export const methodLabel = (m: PaymentMethod) => METHODS.find((x) => x.value === m)?.label ?? m;

export const EVIDENCE_ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf';
const EVIDENCE_MAX_BYTES = 10 * 1024 * 1024;

export const paymentRules: Record<string, Rule[]> = {
  method: [(v) => (v ? null : 'Choose how they paid.')],
  paidOn: [
    (v) => (v ? null : 'Pick the date they paid.'),
    (v) => (v && v > todayIso() ? "The date can't be in the future." : null),
  ],
  reference: [(v) => ((v ?? '').length > 200 ? 'Use 200 characters or fewer.' : null)],
  note: [(v) => ((v ?? '').length > 1000 ? 'Use 1,000 characters or fewer.' : null)],
};

export function readPayment(form: HTMLFormElement): PaymentInput {
  const f = new FormData(form);
  const text = (k: string) => String(f.get(k) ?? '').trim() || undefined;
  return {
    method: f.get('method') as PaymentMethod,
    paidOn: text('paidOn'),
    reference: text('reference'),
    note: text('note'),
  };
}

const errorCode = (err: unknown) => (err as { body?: { code?: unknown } } | undefined)?.body?.code;

/** Our copy for the payment-related error codes; falls back to the server's message. */
export function paymentErrorText(err: unknown) {
  const code = errorCode(err);
  const fieldCode = (err as { body?: { errors?: { field: string; code: string }[] } } | undefined)
    ?.body?.errors?.[0]?.code;
  if (code === 'already_paid') return 'This membership is already paid. Refresh to see it.';
  if (code === 'payment_required') return 'Record the payment before approving.';
  if (code === 'payment_amount_mismatch')
    return 'The payment was for a different price. Void it, then record the payment again for this plan.';
  if (fieldCode === 'future_date') return "The date paid can't be in the future.";
  return errorMessage(err);
}

/** Uploads the optional file after the payment exists. The payment stays recorded if this fails. */
export async function attachEvidence(paymentId: string, file: File | null) {
  if (!file) return true;
  try {
    await uploadPaymentEvidence(paymentId, file);
    return true;
  } catch (err) {
    toast.error(
      err instanceof ApiError && err.status === 422
        ? "Payment saved, but we couldn't use that file. Add a JPEG, PNG, WebP or PDF from the member's payments."
        : "Payment saved, but the file didn't upload. Add it again from the member's payments.",
    );
    return false;
  }
}

export function PaymentFields(props: {
  form: ReturnType<typeof createFormErrors>;
  amount: { minor: number; currency: string } | null;
  file: File | null;
  onFile: (file: File | null) => void;
  idPrefix?: string;
}) {
  const id = (name: string) => `${props.idPrefix ?? 'pay'}-${name}`;
  const err = (name: string) => props.form.error(name);
  const described = (name: string) => (err(name) ? errorId(id(name)) : undefined);
  const [fileError, setFileError] = createSignal<string | null>(null);
  let fileInput!: HTMLInputElement;

  return (
    <div class="grid gap-4">
      <div class="flex items-baseline justify-between rounded-input bg-muted px-4 py-3">
        <span class="text-sm text-muted-foreground">Amount</span>
        <span class="font-display text-2xl font-bold tabular-nums">
          {props.amount ? formatMoney(props.amount.minor, props.amount.currency) : '—'}
        </span>
      </div>
      <fieldset
        aria-invalid={err('method') ? 'true' : undefined}
        aria-describedby={described('method')}
      >
        <legend class="mb-2 text-[13px] leading-[18px] font-medium">How they paid</legend>
        <div class="grid grid-cols-3 gap-2">
          <For each={METHODS}>
            {(m) => (
              <label class="flex h-12 cursor-pointer items-center justify-center rounded-input border border-border bg-card text-sm font-medium has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
                <input type="radio" name="method" value={m.value} class="sr-only" />
                {m.label}
              </label>
            )}
          </For>
        </div>
        <Show when={err('method')}>
          <p id={errorId(id('method'))} class="mt-1.5 text-sm text-danger">
            {err('method')}
          </p>
        </Show>
      </fieldset>
      <div class="grid gap-4 sm:grid-cols-2">
        <Field label="Date paid" for={id('paidOn')} error={err('paidOn')}>
          <input
            id={id('paidOn')}
            name="paidOn"
            type="date"
            max={todayIso()}
            value={todayIso()}
            aria-invalid={err('paidOn') ? 'true' : undefined}
            aria-describedby={described('paidOn')}
            class={inputClass}
          />
        </Field>
        <Field label="Reference" for={id('reference')} optional error={err('reference')}>
          <input
            id={id('reference')}
            name="reference"
            maxlength={200}
            placeholder="Receipt or transfer ref."
            aria-invalid={err('reference') ? 'true' : undefined}
            aria-describedby={described('reference')}
            class={inputClass}
          />
        </Field>
      </div>
      <Field label="Note" for={id('note')} optional error={err('note')}>
        <textarea
          id={id('note')}
          name="note"
          rows="2"
          maxlength={1000}
          aria-invalid={err('note') ? 'true' : undefined}
          aria-describedby={described('note')}
          class={inputClass + ' h-auto py-3'}
        />
      </Field>
      <div>
        <p class="mb-2 text-[13px] leading-[18px] font-medium">
          Proof of payment <span class="font-normal text-muted-foreground">(optional)</span>
        </p>
        <input
          ref={fileInput}
          type="file"
          accept={EVIDENCE_ACCEPT}
          class="sr-only"
          tabindex="-1"
          aria-hidden="true"
          onChange={(e) => {
            const f = e.currentTarget.files?.[0] ?? null;
            e.currentTarget.value = '';
            if (f && f.size > EVIDENCE_MAX_BYTES) {
              setFileError('That file is too big. Pick one under 10 MB.');
              return;
            }
            setFileError(null);
            props.onFile(f);
          }}
        />
        <Show
          when={props.file}
          fallback={
            <Button
              type="button"
              variant="outline"
              class="h-12 w-full gap-2 rounded-input"
              onClick={() => fileInput.click()}
            >
              <Icon name="paperclip" class="size-4" /> Attach a screenshot or PDF
            </Button>
          }
        >
          {(f) => (
            <div class="flex items-center gap-3 rounded-input border border-border px-3 py-2">
              <Icon name="file" class="size-5 shrink-0 text-muted-foreground" />
              <span class="min-w-0 flex-1 truncate text-sm">{f().name}</span>
              <Button
                type="button"
                variant="ghost"
                class="h-9 rounded-full px-3"
                onClick={() => fileInput.click()}
              >
                Change
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                class="rounded-full"
                aria-label="Remove file"
                onClick={() => props.onFile(null)}
              >
                <Icon name="x" class="size-4" />
              </Button>
            </div>
          )}
        </Show>
        <p class={cn('mt-1.5 text-xs', fileError() ? 'text-danger' : 'text-muted-foreground')}>
          {fileError() ?? 'JPEG, PNG, WebP or PDF, up to 10 MB.'}
        </p>
      </div>
    </div>
  );
}

/** Record the payment for one membership period. Staff and admins can both use it. */
export function RecordPaymentForm(props: {
  membershipId: string;
  amount: { minor: number; currency: string } | null;
  onRecorded: (payment: Payment) => void;
  onCancel?: () => void;
  idPrefix?: string;
}) {
  const v = createFormErrors(paymentRules);
  const [file, setFile] = createSignal<File | null>(null);
  const [busy, setBusy] = createSignal(false);

  async function submit(form: HTMLFormElement) {
    setBusy(true);
    try {
      const payment = await recordPayment(props.membershipId, readPayment(form));
      await attachEvidence(payment.id, file());
      toast.success('Payment recorded');
      props.onRecorded(payment);
    } catch (err) {
      const fieldCode = (err as { body?: { errors?: { field: string; code: string }[] } })?.body
        ?.errors?.[0];
      if (fieldCode?.field === 'paidOn') v.fail(form, { paidOn: paymentErrorText(err) });
      else toast.error(paymentErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      class="grid gap-4"
      {...v.formProps}
      onSubmit={(e) => {
        e.preventDefault();
        if (v.validate(e.currentTarget)) void submit(e.currentTarget);
      }}
    >
      <PaymentFields
        form={v}
        amount={props.amount}
        file={file()}
        onFile={setFile}
        idPrefix={props.idPrefix}
      />
      <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Show when={props.onCancel}>
          <Button
            type="button"
            variant="outline"
            class="h-12 rounded-full px-6"
            onClick={() => props.onCancel?.()}
          >
            Cancel
          </Button>
        </Show>
        <Button type="submit" class="h-12 rounded-full px-6" loading={busy()}>
          Record payment
        </Button>
      </div>
    </form>
  );
}

/** One-line summary of a payment, for the approval panel. */
export function PaidSummary(props: { payment: Payment }) {
  const p = () => props.payment;
  return (
    <div class="flex items-start gap-3 rounded-input bg-success/10 px-4 py-3 text-sm">
      <Icon name="checkCircle" class="mt-0.5 size-5 shrink-0 text-success" />
      <div class="min-w-0">
        <p class="font-semibold">
          Paid {formatMoney(p().amountMinor, p().currency)} · {methodLabel(p().method)}
        </p>
        <p class="text-muted-foreground">
          {formatDate(p().paidOn)} · recorded by {p().recordedBy.name}
        </p>
      </div>
    </div>
  );
}

export function EvidenceLink(props: { payment: Payment }) {
  const [preview, setPreview] = createSignal(false);
  const ev = () => props.payment.evidence;
  const isPdf = () => ev()?.contentType === 'application/pdf';
  return (
    <Show when={ev()}>
      {(e) => (
        <>
          <Show
            when={!isPdf()}
            fallback={
              <a
                href={e().url}
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-2"
              >
                <Icon name="file" class="size-4" /> View PDF
              </a>
            }
          >
            <button
              type="button"
              class="inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-2"
              onClick={() => setPreview(true)}
            >
              <Icon name="paperclip" class="size-4" /> View proof
            </button>
          </Show>
          <Dialog open={preview()} onOpenChange={setPreview}>
            <DialogContent class="sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Proof of payment</DialogTitle>
                <DialogDescription>
                  {props.payment.member.name} · {formatDate(props.payment.paidOn)}
                </DialogDescription>
              </DialogHeader>
              <img
                src={e().url}
                alt="Proof of payment"
                class="max-h-[70dvh] w-full rounded-input object-contain"
              />
            </DialogContent>
          </Dialog>
        </>
      )}
    </Show>
  );
}

export function PaymentItem(props: {
  payment: Payment;
  canVoid: boolean;
  showMember?: boolean;
  onChanged: () => void;
}) {
  const p = () => props.payment;
  const [voiding, setVoiding] = createSignal(false);
  const [uploading, setUploading] = createSignal(false);
  let fileInput!: HTMLInputElement;
  return (
    <li class={cn('grid gap-2 py-4', p().voided && 'opacity-70')}>
      <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p class={cn('font-semibold tabular-nums', p().voided && 'line-through')}>
          {formatMoney(p().amountMinor, p().currency)}
          <span class="font-normal text-muted-foreground"> · {methodLabel(p().method)}</span>
        </p>
        <Show when={p().voided}>
          <span class="rounded-full bg-danger/10 px-2.5 py-0.5 text-xs font-semibold text-danger">
            Voided
          </span>
        </Show>
      </div>
      <Show when={props.showMember}>
        <a href={`/admin/members/${p().member.id}`} class="text-sm font-medium hover:underline">
          {p().member.name}
          <Show when={p().member.memberNo}>
            <span class="text-muted-foreground"> · {p().member.memberNo}</span>
          </Show>
        </a>
      </Show>
      <p class="text-sm text-muted-foreground">
        {p().planName} · paid {formatDate(p().paidOn)}
        <Show when={p().reference}> · Ref. {p().reference}</Show>
      </p>
      <Show when={p().note}>
        <p class="text-sm [overflow-wrap:anywhere]">{p().note}</p>
      </Show>
      <p class="text-xs text-muted-foreground">
        Recorded by {p().recordedBy.name}, {formatDateTime(p().recordedAt)}
      </p>
      <Show when={p().voided}>
        {(vd) => (
          <p class="text-xs text-danger">
            Voided by {vd().by.name}, {formatDateTime(vd().at)}: {vd().reason}
          </p>
        )}
      </Show>
      <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
        <EvidenceLink payment={p()} />
        <Show when={!p().voided}>
          <input
            ref={fileInput}
            type="file"
            accept={EVIDENCE_ACCEPT}
            class="sr-only"
            tabindex="-1"
            aria-hidden="true"
            onChange={async (e) => {
              const f = e.currentTarget.files?.[0];
              e.currentTarget.value = '';
              if (!f) return;
              if (f.size > EVIDENCE_MAX_BYTES) {
                toast.error('That file is too big. Pick one under 10 MB.');
                return;
              }
              setUploading(true);
              try {
                await uploadPaymentEvidence(p().id, f);
                toast.success('Proof added');
                props.onChanged();
              } catch (err) {
                toast.error(
                  err instanceof ApiError && err.status === 422
                    ? 'Use a JPEG, PNG, WebP or PDF.'
                    : errorMessage(err),
                );
              } finally {
                setUploading(false);
              }
            }}
          />
          <Button
            variant="ghost"
            class="h-9 gap-1.5 rounded-full px-3"
            loading={uploading()}
            onClick={() => fileInput.click()}
          >
            <Icon name="paperclip" class="size-4" />
            {p().evidence ? 'Replace proof' : 'Add proof'}
          </Button>
          <Show when={props.canVoid}>
            <Button
              variant="ghost"
              class="h-9 rounded-full px-3 text-danger hover:bg-danger/10 hover:text-danger"
              onClick={() => setVoiding(true)}
            >
              Void
            </Button>
          </Show>
        </Show>
      </div>
      <VoidPaymentDialog
        open={voiding()}
        payment={p()}
        onOpenChange={setVoiding}
        onDone={props.onChanged}
      />
    </li>
  );
}

function VoidPaymentDialog(props: {
  open: boolean;
  payment: Payment;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}) {
  const [reason, setReason] = createSignal('');
  const [error, setError] = createSignal<string | null>(null);
  const [busy, setBusy] = createSignal(false);
  return (
    <Dialog open={props.open} onOpenChange={(o) => props.onOpenChange(o)}>
      <DialogContent>
        <form
          class="grid gap-4"
          novalidate
          onSubmit={async (e) => {
            e.preventDefault();
            if (!reason().trim()) {
              setError('Say why you are voiding this payment.');
              return;
            }
            setBusy(true);
            try {
              await voidPayment(props.payment.id, reason().trim());
              toast.success('Payment voided');
              props.onOpenChange(false);
              props.onDone();
            } catch (err) {
              setError(errorMessage(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>Void this payment?</DialogTitle>
            <DialogDescription>
              {formatMoney(props.payment.amountMinor, props.payment.currency)} from{' '}
              {props.payment.member.name}. It stays in the records as voided, and a new payment can
              then be recorded.
            </DialogDescription>
          </DialogHeader>
          <Field label="Reason" for={`void-${props.payment.id}`} error={error()}>
            <textarea
              id={`void-${props.payment.id}`}
              rows="3"
              value={reason()}
              aria-invalid={error() ? 'true' : undefined}
              aria-describedby={error() ? errorId(`void-${props.payment.id}`) : undefined}
              onInput={(e) => {
                setReason(e.currentTarget.value);
                setError(null);
              }}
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
              loading={busy()}
            >
              Void payment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
