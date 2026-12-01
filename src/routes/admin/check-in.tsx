import { Title } from '@solidjs/meta';
import { createMemo, createSignal, For, Loading, Match, Show, Switch } from 'solid-js';
import { manualLabel } from '~/components/app/check-in-row';
import {
  bigButton,
  EmptyState,
  Field,
  inputClass,
  LoadingBlock,
  MemberAvatar,
  PageHeader,
  Panel,
  StatusBadge,
} from '~/components/app/common';
import { refusals } from '~/components/check-in/result-screens';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import type { CheckInResponse } from '~/lib/check-in/types';
import { listMembers, manualCheckIn } from '~/lib/data';
import type { ManualReason, MemberListItem as Member } from '~/lib/data/types';
import { createDebounced } from '~/lib/debounce';
import { errorMessage, formatDate } from '~/lib/format';
import { pageTitle } from '~/lib/gym';
import { me } from '~/lib/session';
import { cn } from '~/lib/utils';

const reasons: ManualReason[] = ['no_signal', 'phone_unavailable', 'app_problem', 'other'];

export default function ManualCheckIn() {
  const [query, setQuery] = createSignal('');
  const q = createDebounced(query, '', 250);
  const results = createMemo(() => (q().trim().length >= 2 ? listMembers(q(), 'all', 1, 8) : null));
  const [picked, setPicked] = createSignal<Member | null>(null);
  const [reason, setReason] = createSignal<ManualReason | null>(null);
  const [note, setNote] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);
  const [result, setResult] = createSignal<CheckInResponse | null>(null);

  function reset() {
    setPicked(null);
    setReason(null);
    setNote('');
    setQuery('');
    setResult(null);
    setError(null);
  }

  async function submit() {
    const m = picked();
    const r = reason();
    if (!m || !r) return;
    if (r === 'other' && !note().trim())
      return setError('Add a short note when the reason is Other.');
    setBusy(true);
    setError(null);
    try {
      setResult(await manualCheckIn(m.id, r, note().trim() || undefined));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Title>{pageTitle('Manual check-in')}</Title>
      <PageHeader
        title="Manual check-in"
        back={
          me()?.user.role === 'admin'
            ? { href: '/admin/today', label: 'Today', phoneOnly: true }
            : undefined
        }
        description="For members with no signal, no phone, or an app problem."
      />
      <div class="mx-auto grid max-w-2xl gap-4">
        <Switch>
          <Match when={result()}>
            {(r) => <ManualResult result={r()} member={picked()!} onDone={reset} />}
          </Match>
          <Match when={picked()}>
            {(m) => (
              <Panel>
                <div class="flex items-center gap-3">
                  <MemberAvatar
                    firstName={m().firstName}
                    lastName={m().lastName}
                    photoUrl={m().photoUrl}
                    class="size-14"
                  />
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-lg font-semibold">
                      {m().firstName} {m().lastName}
                    </p>
                    <p class="text-sm text-muted-foreground">
                      {m().memberNo} · {m().phone}
                    </p>
                  </div>
                  <StatusBadge status={m().status} />
                </div>
                <fieldset class="mt-6 grid gap-2">
                  <legend class="mb-2 text-sm font-medium">Why at the desk?</legend>
                  <div class="grid grid-cols-2 gap-2">
                    <For each={reasons}>
                      {(r) => (
                        <label class="flex h-12 cursor-pointer items-center gap-2 rounded-input px-3 ring-1 ring-border has-[:checked]:bg-primary has-[:checked]:text-primary-foreground has-[:checked]:ring-primary">
                          <input
                            type="radio"
                            name="reason"
                            class="sr-only"
                            onChange={() => setReason(r)}
                          />
                          {manualLabel[r]}
                        </label>
                      )}
                    </For>
                  </div>
                </fieldset>
                <Show when={reason() === 'other'}>
                  <div class="mt-4">
                    <Field label="Note" for="note" error={error()}>
                      <input
                        id="note"
                        value={note()}
                        onInput={(e) => setNote(e.currentTarget.value)}
                        class={inputClass}
                      />
                    </Field>
                  </div>
                </Show>
                <Show when={error() && reason() !== 'other'}>
                  <p role="alert" class="mt-4 text-sm text-danger">
                    {error()}
                  </p>
                </Show>
                <div class="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button variant="outline" class="h-14 rounded-full px-6" onClick={reset}>
                    Pick someone else
                  </Button>
                  <Button
                    class={bigButton}
                    disabled={!reason() || busy()}
                    onClick={() => void submit()}
                  >
                    {busy() ? 'Checking in…' : 'Check in'}
                  </Button>
                </div>
              </Panel>
            )}
          </Match>
          <Match when={true}>
            <Panel>
              <Field label="Find member" for="q" hint="Name, phone or member number.">
                <div class="relative">
                  <Icon
                    name="search"
                    class="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
                  />
                  <input
                    id="q"
                    type="search"
                    autocomplete="off"
                    value={query()}
                    onInput={(e) => setQuery(e.currentTarget.value)}
                    class={cn(inputClass, 'pl-11')}
                    placeholder="e.g. Ada or FG-000001"
                  />
                </div>
              </Field>
              <Show when={results()}>
                {(res) => (
                  <Loading fallback={<LoadingBlock />}>
                    <Show
                      when={res().items.length}
                      fallback={
                        <div class="mt-4">
                          <EmptyState title="No members found" />
                        </div>
                      }
                    >
                      <ul class="mt-4 divide-y divide-border">
                        <For each={res().items}>
                          {(m) => (
                            <li>
                              <button
                                class="flex w-full items-center gap-3 py-3 text-left hover:bg-secondary/40"
                                onClick={() => setPicked(m)}
                              >
                                <MemberAvatar
                                  firstName={m.firstName}
                                  lastName={m.lastName}
                                  photoUrl={m.photoUrl}
                                />
                                <span class="min-w-0 flex-1">
                                  <span class="block truncate font-medium">
                                    {m.firstName} {m.lastName}
                                  </span>
                                  <span class="text-sm text-muted-foreground">
                                    {m.memberNo} · {m.phone}
                                  </span>
                                </span>
                                <StatusBadge status={m.status} />
                              </button>
                            </li>
                          )}
                        </For>
                      </ul>
                    </Show>
                  </Loading>
                )}
              </Show>
            </Panel>
          </Match>
        </Switch>
      </div>
    </>
  );
}

function ManualResult(props: { result: CheckInResponse; member: Member; onDone: () => void }) {
  const ok = () => props.result.result === 'granted';
  const refusal = () => (props.result.reason ? refusals[props.result.reason] : null);
  return (
    <Panel class="text-center">
      <span
        class={cn(
          'mx-auto inline-flex size-16 items-center justify-center rounded-full text-white',
          ok() ? 'bg-success' : 'bg-danger',
        )}
      >
        <Icon name={ok() ? 'check' : 'xCircle'} class="size-8" stroke-width={2.5} />
      </span>
      <h2 class="mt-4 font-display text-[32px] leading-none font-bold">
        {ok()
          ? `${props.member.firstName} is checked in`
          : (refusal()?.headline ?? 'Not checked in')}
      </h2>
      <p class="mt-2 text-muted-foreground">
        {ok()
          ? `Membership valid until ${formatDate(props.result.member?.membershipEndsAt)}.`
          : 'The membership is not active, so the visit was not counted. The attempt is logged.'}
      </p>
      <Button class={cn(bigButton, 'mt-6')} onClick={() => props.onDone()}>
        Check in someone else
      </Button>
    </Panel>
  );
}
