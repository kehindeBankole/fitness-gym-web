import type { JSX } from '@solidjs/web';
import { createSignal, flush, onSettled, Show, type ParentProps } from 'solid-js';
import type { MemberStatus } from '~/lib/data/types';
import { initials, statusLabel } from '~/lib/format';
import { Icon } from '~/components/icons';
import { cn } from '~/lib/utils';

export const bigButton = 'h-14 w-full rounded-full text-base font-semibold sm:w-auto sm:px-8';

/** The one main action on a screen (Home): lime accent, dark text, 64px. */
export const accentButton =
  'h-16 w-full gap-2 rounded-full bg-lime text-lg font-semibold text-primary hover:bg-lime/85 sm:w-full';

const statusTone: Record<MemberStatus, string> = {
  no_plan: 'bg-neutral/12 text-neutral',
  active: 'bg-success/12 text-success',
  pending: 'bg-warning/20 text-on-warning',
  frozen: 'bg-neutral/12 text-neutral',
  expired: 'bg-danger/12 text-danger',
  cancelled: 'bg-danger/12 text-danger',
  rejected: 'bg-danger/12 text-danger',
};

export function StatusBadge(props: { status: MemberStatus; class?: string }) {
  return (
    <span
      class={cn(
        'inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold',
        statusTone[props.status],
        props.class,
      )}
    >
      {statusLabel[props.status]}
    </span>
  );
}

export function MemberAvatar(props: {
  firstName: string;
  lastName: string;
  photoUrl: string | null;
  class?: string;
}) {
  return (
    <span
      class={cn(
        'relative inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-sm font-semibold text-secondary-foreground',
        props.class,
      )}
    >
      <Show when={props.photoUrl} fallback={initials(props.firstName, props.lastName)}>
        {(url) => <img src={url()} alt="" class="size-full object-cover" loading="lazy" />}
      </Show>
    </span>
  );
}

export function PageHeader(props: {
  title: string;
  description?: string;
  actions?: JSX.Element;
  /** `phoneOnly`: a top-level page on desktop that sits under More on phones. */
  back?: { href: string; label: string; phoneOnly?: boolean };
}) {
  return (
    <div class="mb-6">
      <Show when={!props.back?.phoneOnly && props.back}>
        {(b) => (
          <div class="mb-4 hidden lg:block">
            <BackButton href={b().href} label={b().label} responsive />
          </div>
        )}
      </Show>
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div class="flex min-w-0 items-center gap-3">
          <Show when={props.back}>
            {(b) => (
              <span class="lg:hidden">
                <BackButton href={b().href} label={b().label} />
              </span>
            )}
          </Show>
          <div class="min-w-0">
            <h1 class="font-display text-[40px] leading-none font-bold tracking-tight [overflow-wrap:anywhere]">
              {props.title}
            </h1>
            <Show when={props.description}>
              <p class="mt-2 text-sm text-muted-foreground">{props.description}</p>
            </Show>
          </div>
        </div>
        <Show when={props.actions}>
          <div class="flex gap-2">{props.actions}</div>
        </Show>
      </div>
    </div>
  );
}

export function Panel(
  props: ParentProps<{ class?: string; title?: string; actions?: JSX.Element }>,
) {
  return (
    <section class={cn('min-w-0 rounded-[20px] bg-card p-5 ring-1 ring-foreground/5', props.class)}>
      <Show when={props.title}>
        <div class="mb-4 flex items-center justify-between gap-2">
          <h2 class="text-lg font-semibold">{props.title}</h2>
          {props.actions}
        </div>
      </Show>
      {props.children}
    </section>
  );
}

export const errorId = (fieldId: string) => `${fieldId}-error`;

export function Field(
  props: ParentProps<{
    label: string;
    for: string;
    hint?: string;
    error?: string | null;
    errorAction?: JSX.Element;
    optional?: boolean;
  }>,
) {
  return (
    <div class="grid gap-1.5">
      <label for={props.for} class="text-[13px] leading-[18px] font-medium">
        {props.label}
        <Show when={props.optional}>
          <span class="font-normal text-muted-foreground"> (optional)</span>
        </Show>
      </label>
      <div data-field>{props.children}</div>
      <Show
        when={props.error?.trim()}
        fallback={
          <Show when={props.hint}>
            <p class="text-xs text-muted-foreground">{props.hint}</p>
          </Show>
        }
      >
        <p id={errorId(props.for)} class="flex items-start gap-1.5 text-[13px] text-danger">
          <Icon name="alert" class="mt-px size-4 shrink-0" />
          <span>
            {props.error} {props.errorAction}
          </span>
        </p>
      </Show>
    </div>
  );
}

export const inputClass =
  'h-12 w-full rounded-input border border-input bg-card px-3.5 text-base outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 aria-invalid:border-2 aria-invalid:border-danger aria-invalid:focus-visible:border-danger aria-invalid:focus-visible:ring-danger/25 disabled:opacity-50';

export const selectClass = cn(
  inputClass,
  'appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%236B7280%27 stroke-width=%272%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E")] bg-[length:20px] bg-[right_12px_center] bg-no-repeat pr-10',
);

export function LoadingBlock(props: { label?: string }) {
  return (
    <div role="status" class="grid gap-3 py-6">
      <span class="sr-only">{props.label ?? 'Loading'}</span>
      <div class="h-5 w-1/3 animate-pulse rounded-full bg-secondary motion-reduce:animate-none" />
      <div class="h-24 animate-pulse rounded-[20px] bg-secondary motion-reduce:animate-none" />
      <div class="h-24 animate-pulse rounded-[20px] bg-secondary motion-reduce:animate-none" />
    </div>
  );
}

export function EmptyState(props: { title: string; body?: string }) {
  return (
    <div class="rounded-[20px] border border-dashed border-border p-8 text-center">
      <p class="font-medium">{props.title}</p>
      <Show when={props.body}>
        <p class="mt-1 text-sm text-muted-foreground">{props.body}</p>
      </Show>
    </div>
  );
}

type FormErrors = { error: (name: string) => string | null };

/** Label + input wired to a form's inline errors (aria-invalid / aria-describedby). */
export function TextField(props: {
  form: FormErrors;
  name: string;
  label: string;
  type?: string;
  autocomplete?: string;
  hint?: string;
  optional?: boolean;
  value?: string;
  disabled?: boolean;
  placeholder?: string;
  errorAction?: JSX.Element;
  /** Point at another field's message (login shows one message under Password). */
  describedBy?: string;
}) {
  const error = () => props.form.error(props.name);
  const [draft, setDraft] = createSignal(() => props.value ?? '');
  const [shown, setShown] = createSignal(false);
  const isPassword = () => props.type === 'password';
  let input!: HTMLInputElement;

  onSettled(() => {
    const form = input.form;
    if (!form || !isPassword()) return;
    const hide = () => setShown(false);
    form.addEventListener('submit', hide);
    return () => form.removeEventListener('submit', hide);
  });

  function toggle() {
    const start = input.selectionStart;
    const end = input.selectionEnd;
    setShown((v) => !v);
    flush();
    input.focus();
    if (start != null && end != null) input.setSelectionRange(start, end);
  }

  return (
    <Field
      label={props.label}
      for={props.name}
      hint={props.hint}
      optional={props.optional}
      error={error()}
      errorAction={props.errorAction}
    >
      <div class="relative">
        <input
          ref={input}
          id={props.name}
          name={props.name}
          type={isPassword() && shown() ? 'text' : (props.type ?? 'text')}
          autocomplete={props.autocomplete}
          value={draft()}
          onInput={(e) => setDraft(e.currentTarget.value)}
          disabled={props.disabled}
          placeholder={props.placeholder}
          aria-invalid={error() ? 'true' : undefined}
          aria-describedby={error() ? (props.describedBy ?? errorId(props.name)) : undefined}
          class={cn(inputClass, isPassword() && 'pr-12')}
        />
        <Show when={isPassword()}>
          <button
            type="button"
            aria-label={shown() ? 'Hide password' : 'Show password'}
            aria-pressed={shown() ? 'true' : 'false'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={toggle}
            class="absolute inset-y-0 right-0 inline-flex w-12 items-center justify-center rounded-r-input text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Icon name={shown() ? 'eyeOff' : 'eye'} class="size-5" />
          </button>
        </Show>
      </div>
    </Field>
  );
}

/**
 * Back to the parent page (a link, not history.back(), so it works after a refresh).
 * `responsive`: 40px pill with the parent's name on desktop, 44px round chevron on phones.
 */
export function BackButton(props: {
  href: string;
  label: string;
  responsive?: boolean;
  class?: string;
}) {
  return (
    <>
      <a
        href={props.href}
        aria-label={`Back to ${props.label}`}
        class={cn(
          'inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card transition-colors hover:bg-secondary',
          props.responsive && 'lg:hidden',
          props.class,
        )}
      >
        <Icon name="chevronLeft" class="size-5" />
      </a>
      <Show when={props.responsive}>
        <a
          href={props.href}
          class={cn(
            'hidden h-10 items-center gap-1 rounded-full border border-border bg-card pr-4 pl-3 text-sm font-medium transition-colors hover:bg-secondary lg:inline-flex',
            props.class,
          )}
        >
          <Icon name="chevronLeft" class="size-4" />
          {props.label}
        </a>
      </Show>
    </>
  );
}
