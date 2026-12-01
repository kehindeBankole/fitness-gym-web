import { Title } from '@solidjs/meta';
import { useParams } from '@solidjs/router';
import { createMemo, createSignal, For, Loading, refresh, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import { CheckInRowItem } from '~/components/app/check-in-row';
import {
  EmptyState,
  inputClass,
  LoadingBlock,
  MemberAvatar,
  Panel,
  StatusBadge,
  BackButton,
} from '~/components/app/common';
import { MembershipDialogs, type MembershipAction } from '~/components/app/membership-dialogs';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import { PHOTO_ACCEPT, photoErrorText } from '~/components/app/photo-picker';
import { ApiError } from '~/lib/api';
import { parentHref } from '~/lib/back';
import { addNote, getMember, listNotes, uploadMemberPhoto } from '~/lib/data';
import { errorMessage, formatDate, formatDateTime, formatMoney } from '~/lib/format';
import { pageTitle } from '~/lib/gym';
import { me } from '~/lib/session';

export default function MemberDetailPage() {
  const params = useParams<{ id: string }>();
  const detail = createMemo(() => getMember(params.id));
  const notes = createMemo(() => listNotes(params.id));
  const [action, setAction] = createSignal<MembershipAction | null>(null);
  const [note, setNote] = createSignal('');
  const [savingNote, setSavingNote] = createSignal(false);
  const isAdmin = () => me()?.user.role === 'admin';

  async function changePhoto(file: File) {
    try {
      await uploadMemberPhoto(params.id, file);
      refresh(detail);
      toast.success('Photo updated');
    } catch (err) {
      toast.error(photoErrorText(err instanceof ApiError ? err.status : null));
    }
  }

  async function saveNote() {
    if (!note().trim() || savingNote()) return;
    setSavingNote(true);
    try {
      await addNote(params.id, note().trim());
      setNote('');
      refresh(notes);
      toast.success('Note added');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingNote(false);
    }
  }

  return (
    <>
      <div class="mb-4">
        <BackButton href={parentHref('/admin/members')} label="Members" responsive />
      </div>
      <Loading fallback={<LoadingBlock />}>
        <Title>{pageTitle(`${detail().firstName} ${detail().lastName}`)}</Title>
        <div class="grid gap-4 lg:grid-cols-[1fr_360px]">
          <div class="grid content-start gap-4">
            <Panel>
              <div class="flex flex-wrap items-center gap-4">
                <label class="group relative cursor-pointer" title="Take or upload a photo">
                  <MemberAvatar
                    firstName={detail().firstName}
                    lastName={detail().lastName}
                    photoUrl={detail().photoUrl}
                    class="size-20 text-xl"
                  />
                  <span class="absolute -right-1 -bottom-1 inline-flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-card">
                    <Icon name="camera" class="size-4" />
                  </span>
                  <input
                    type="file"
                    accept={PHOTO_ACCEPT}
                    class="sr-only"
                    aria-label="Change member photo"
                    onChange={(e) => {
                      const file = e.currentTarget.files?.[0];
                      e.currentTarget.value = '';
                      if (file) void changePhoto(file);
                    }}
                  />
                </label>
                <div class="min-w-0 flex-1">
                  <h1 class="font-display text-[40px] leading-none font-bold [overflow-wrap:anywhere]">
                    {detail().firstName} {detail().lastName}
                  </h1>
                  <p class="mt-1 text-sm text-muted-foreground">
                    {detail().memberNo} · Member since {formatDate(detail().stats.memberSince)}
                  </p>
                </div>
              </div>
              <div class="mt-5 grid grid-cols-3 gap-3 text-center">
                <Stat label="This month" value={String(detail().stats.visitsThisMonth)} />
                <Stat label="Total visits" value={String(detail().stats.totalVisits)} />
                <Stat
                  label="Last visit"
                  value={detail().stats.lastVisitAt ? formatDate(detail().stats.lastVisitAt) : '—'}
                  small
                />
              </div>
            </Panel>

            <Show when={detail().currentMembership}>
              {(ms) => (
                <Panel title="Membership" actions={<StatusBadge status={ms().status} />}>
                  <p class="text-xl font-semibold">{ms().planName}</p>
                  <p class="mt-1 text-sm text-muted-foreground">
                    <Show when={ms().startsAt} fallback="Not approved yet">
                      {formatDate(ms().startsAt)} to {formatDate(ms().endsAt)}
                    </Show>
                    <Show when={ms().status === 'frozen'}>
                      {' '}
                      · Paused until {formatDate(ms().frozenUntil)}
                    </Show>
                  </p>
                  <Show when={isAdmin()}>
                    <div class="mt-5 flex flex-wrap gap-2">
                      <Show when={ms().status === 'pending'}>
                        <Button as="a" href="/admin/approvals" class="h-11 rounded-full px-5">
                          Review in Approvals
                        </Button>
                      </Show>
                      <Show when={ms().status === 'active'}>
                        <Button
                          variant="outline"
                          class="h-11 rounded-full px-5"
                          onClick={() => setAction('freeze')}
                        >
                          Pause
                        </Button>
                        <Button
                          variant="outline"
                          class="h-11 rounded-full px-5"
                          onClick={() => setAction('change-plan')}
                        >
                          Change plan
                        </Button>
                      </Show>
                      <Show when={ms().status === 'frozen'}>
                        <Button
                          variant="outline"
                          class="h-11 rounded-full px-5"
                          onClick={() => setAction('unfreeze')}
                        >
                          Resume
                        </Button>
                      </Show>
                      <Show when={ms().status === 'active' || ms().status === 'frozen'}>
                        <Button
                          variant="destructive"
                          class="h-11 rounded-full px-5"
                          onClick={() => setAction('cancel')}
                        >
                          Cancel membership
                        </Button>
                      </Show>
                    </div>
                  </Show>
                  <MembershipDialogs
                    action={action()}
                    membership={ms()}
                    onClose={() => setAction(null)}
                    onDone={() => {
                      setAction(null);
                      refresh(detail);
                    }}
                  />
                </Panel>
              )}
            </Show>

            <Panel title="Recent check-ins">
              <Show
                when={detail().checkIns.length}
                fallback={<EmptyState title="No check-ins yet" />}
              >
                <ul class="divide-y divide-border">
                  <For each={detail().checkIns}>
                    {(row) => <CheckInRowItem row={row} showDate />}
                  </For>
                </ul>
              </Show>
            </Panel>

            <Panel title="Membership history">
              <ol class="grid gap-3">
                <For each={detail().memberships}>
                  {(m) => (
                    <li class="flex flex-wrap items-center justify-between gap-2 rounded-input bg-muted p-4 text-sm">
                      <div>
                        <p class="font-semibold">
                          {m.planName}{' '}
                          <Show when={m.priceMinor != null && m.currency}>
                            <span class="font-normal text-muted-foreground">
                              · {formatMoney(m.priceMinor!, m.currency!)}
                            </span>
                          </Show>
                        </p>
                        <p class="text-muted-foreground">
                          <Show when={m.startsAt} fallback="Not started">
                            {formatDate(m.startsAt)} to {formatDate(m.endsAt)}
                          </Show>
                          <Show when={m.approvedBy}>{(a) => <> · Approved by {a().name}</>}</Show>
                        </p>
                      </div>
                      <StatusBadge status={m.status} />
                    </li>
                  )}
                </For>
              </ol>
            </Panel>
          </div>

          <div class="grid content-start gap-4">
            <Panel title="Contact">
              <dl class="grid gap-3 text-sm">
                <Item label="Phone" value={detail().phone ?? '—'} />
                <Item label="Email" value={detail().email} />
                <Item label="Date of birth" value={formatDate(detail().dob)} />
                <Item
                  label="Emergency contact"
                  value={
                    [detail().emergencyContactName, detail().emergencyContactPhone]
                      .filter(Boolean)
                      .join(' · ') || '—'
                  }
                />
              </dl>
            </Panel>
            <Panel title="Staff notes">
              <form
                class="grid gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void saveNote();
                }}
              >
                <label for="note" class="sr-only">
                  New note
                </label>
                <textarea
                  id="note"
                  rows="3"
                  placeholder="Add a note for staff. Notes can't be edited."
                  value={note()}
                  onInput={(e) => setNote(e.currentTarget.value)}
                  class={inputClass + ' h-auto py-3'}
                />
                <Button
                  type="submit"
                  class="h-11 justify-self-end rounded-full px-5"
                  disabled={!note().trim()}
                  loading={savingNote()}
                >
                  Add note
                </Button>
              </form>
              <Loading fallback={<LoadingBlock />}>
                <ul class="mt-4 grid gap-3">
                  <For
                    each={notes()}
                    fallback={<li class="text-sm text-muted-foreground">No notes yet.</li>}
                  >
                    {(n) => (
                      <li class="rounded-input bg-muted p-3 text-sm">
                        <p class="whitespace-pre-line">{n.body}</p>
                        <p class="mt-2 text-xs text-muted-foreground">
                          {n.author.name} · {formatDateTime(n.createdAt)}
                        </p>
                      </li>
                    )}
                  </For>
                </ul>
              </Loading>
            </Panel>
          </div>
        </div>
      </Loading>
    </>
  );
}

function Stat(props: { label: string; value: string; small?: boolean }) {
  return (
    <div class="rounded-input bg-muted p-3">
      <p
        class={
          props.small ? 'text-base font-semibold' : 'font-display text-3xl font-bold tabular-nums'
        }
      >
        {props.value}
      </p>
      <p class="mt-0.5 text-xs text-muted-foreground">{props.label}</p>
    </div>
  );
}

function Item(props: { label: string; value: string }) {
  return (
    <div>
      <dt class="text-muted-foreground">{props.label}</dt>
      <dd class="font-medium break-words">{props.value}</dd>
    </div>
  );
}
