import { createSignal, Show } from 'solid-js';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';

/** Shown once after creating a staff account or resetting its password. Never shown again after Done. */
export function OneTimePassword(props: {
  kind: 'created' | 'reset';
  name: string;
  firstName: string;
  password: string;
  onDone: () => void;
}) {
  const [copied, setCopied] = createSignal(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(props.password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the code is still on screen to type */
    }
  }
  return (
    <div class="grid gap-5 text-center">
      <span class="mx-auto inline-flex size-14 items-center justify-center rounded-full bg-success text-white">
        <Icon name="check" class="size-7" stroke-width={2.5} />
      </span>
      <h2 class="text-xl font-semibold">
        {props.kind === 'created'
          ? `Account created for ${props.name}`
          : `New password for ${props.name}`}
      </h2>
      <div class="grid gap-3 rounded-[20px] bg-muted p-5">
        <p
          class="font-mono text-[28px] font-semibold tracking-[0.12em] select-all"
          aria-label="One-time password"
        >
          {props.password}
        </p>
        <Button
          variant="outline"
          class="mx-auto h-11 gap-2 rounded-full px-5"
          onClick={() => void copy()}
        >
          <Icon name={copied() ? 'check' : 'copy'} class="size-4" />
          <span aria-live="polite">{copied() ? 'Copied' : 'Copy'}</span>
        </Button>
      </div>
      <p class="text-sm">
        Give this to {props.firstName}. They'll set their own password when they sign in.
        <Show when={props.kind === 'reset'}>
          {' '}
          Their old password stops working, and they're signed out everywhere.
        </Show>
      </p>
      <p class="rounded-input bg-warning/20 px-3.5 py-3 text-left text-sm text-on-warning">
        You won't see this password again. If it's lost, use Reset password on the staff list.
      </p>
      <Button class="h-12 rounded-full" onClick={() => props.onDone()}>
        Done
      </Button>
    </div>
  );
}
