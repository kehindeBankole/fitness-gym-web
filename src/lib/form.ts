import { createSignal } from 'solid-js';

export type Rule = (value: string, values: Record<string, string>) => string | null;

export const required =
  (name: string): Rule =>
  (v) =>
    v.trim() ? null : `Enter your ${name}.`;

export const email: Rule = (v) =>
  !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
    ? null
    : 'Enter a valid email, like name@example.com';

export const password: Rule = (v) => (!v || v.length >= 8 ? null : 'Use at least 8 characters.');

export const phone: Rule = (v) =>
  !v.trim() || /^\+?[\d\s()-]{7,}$/.test(v.trim())
    ? null
    : 'Enter a phone number, like 0803 555 0142.';

export const matches =
  (other: string): Rule =>
  (v, all) =>
    v === all[other] ? null : "Passwords don't match.";

const values = (form: HTMLFormElement) =>
  Object.fromEntries(
    [...new FormData(form)].map(([k, v]) => [k, typeof v === 'string' ? v : '']),
  ) as Record<string, string>;

function shake(el: Element) {
  const target = el.closest('[data-field]') ?? el;
  target.classList.remove('field--shake');
  void (target as HTMLElement).offsetWidth;
  target.classList.add('field--shake');
  target.addEventListener('animationend', () => target.classList.remove('field--shake'), {
    once: true,
  });
}

/**
 * Inline validation: shows errors on submit, then on blur; clears a field's error as soon as it is valid.
 * Fields are matched by their `name` attribute.
 */
export function createFormErrors(rules: Record<string, Rule[]>) {
  const [errors, setErrors] = createSignal<Record<string, string | null>>({});
  const [submitted, setSubmitted] = createSignal(false);

  const check = (name: string, all: Record<string, string>) => {
    for (const rule of rules[name] ?? []) {
      const msg = rule(all[name] ?? '', all);
      if (msg) return msg;
    }
    return null;
  };

  const set = (name: string, msg: string | null) => setErrors((e) => ({ ...e, [name]: msg }));

  /** Show errors under fields, shake them and focus the first one. */
  function report(form: HTMLFormElement, next: Record<string, string | null>) {
    setErrors(next);
    const invalid = Object.keys(next)
      .filter((k) => next[k])
      .map((k) => form.elements.namedItem(k))
      .filter((el): el is HTMLInputElement => el instanceof HTMLElement);
    invalid.filter((el) => el.type !== 'checkbox' && el.type !== 'radio').forEach(shake);
    if (invalid.length) {
      navigator.vibrate?.(30);
      invalid[0]?.focus();
    }
  }

  return {
    error: (name: string) => errors()[name] ?? null,

    /** Run on submit. Returns true when the form can be sent. */
    validate(form: HTMLFormElement) {
      setSubmitted(true);
      const all = values(form);
      const next = Object.fromEntries(Object.keys(rules).map((k) => [k, check(k, all)]));
      report(form, next);
      return Object.values(next).every((m) => !m);
    },

    /** Put server errors on fields (e.g. 409 email taken, wrong password). */
    fail(form: HTMLFormElement, fieldErrors: Record<string, string | null>) {
      setSubmitted(true);
      report(form, { ...errors(), ...fieldErrors });
    },

    clear: (name: string) => set(name, null),

    /** Spread onto the <form>: tracks blur and input on every named field. */
    formProps: {
      noValidate: true,
      onFocusOut: (e: FocusEvent) => {
        const el = e.target as HTMLInputElement;
        if (!submitted() || !el.name || !(el.name in rules)) return;
        set(el.name, check(el.name, values(el.form!)));
      },
      onInput: (e: InputEvent) => {
        const el = e.target as HTMLInputElement;
        if (!el.name || !errors()[el.name]) return;
        if (!check(el.name, values(el.form!))) set(el.name, null);
      },
    },
  };
}

type ApiFieldError = { field: string; code: string; message?: string };

const codeText: Record<string, (label: string) => string> = {
  required: (label) => `Enter your ${label}.`,
  email_invalid: () => 'Enter a valid email, like name@example.com',
  email_taken: () => 'This email already has an account.',
  password_too_short: () => 'Use at least 8 characters.',
  phone_invalid: () => 'Enter a phone number, like 0803 555 0142.',
  consent_required: () => 'Tick the box to agree before you join.',
  current_password_wrong: () => "That's not your current password.",
};

/**
 * Maps API field errors ({ errors: [{ field, code }] }) onto form fields using our copy.
 * `fields` maps API field names to [form field name, lower-case label].
 */
export function apiFieldErrors(body: unknown, fields: Record<string, [string, string]>) {
  const list = (body as { errors?: ApiFieldError[] } | undefined)?.errors ?? [];
  const out: Record<string, string> = {};
  for (const e of list) {
    const target = fields[e.field];
    if (!target || out[target[0]]) continue;
    out[target[0]] = (codeText[e.code] ?? (() => 'Check this and try again.'))(target[1]);
  }
  return out;
}
