import { Title } from '@solidjs/meta';
import { useNavigate } from '@solidjs/router';
import { createMemo, createSignal, For, Loading, refresh, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import { EmptyState, LoadingBlock, PageHeader } from '~/components/app/common';
import { OneTimePassword } from '~/components/app/one-time-password';
import { RoleGuard } from '~/components/app/role-guard';
import { SideSheet } from '~/components/app/side-sheet';
import { roleOptions, StaffForm } from '~/components/app/staff-form';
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu';
import {
  deactivateStaff,
  listStaff,
  reactivateStaff,
  resetStaffPassword,
  setStaffRole,
} from '~/lib/data';
import type { StaffMember, StaffRole } from '~/lib/data/types';
import { errorMessage, formatDate, formatDateTime } from '~/lib/format';
import { pageTitle } from '~/lib/gym';
import { me } from '~/lib/session';
import { cn } from '~/lib/utils';

const fullName = (s: StaffMember) => `${s.firstName} ${s.lastName}`;
const isPhone = () => window.innerWidth < 1024;

type Confirm = { kind: 'admin' | 'remove'; staff: StaffMember } | null;
type Reset = { staff: StaffMember; password: string | null } | null;

function StaffPage() {
  const navigate = useNavigate();
  const staff = createMemo(() => listStaff());
  const [confirm, setConfirm] = createSignal<Confirm>(null);
  const [reset, setReset] = createSignal<Reset>(null);
  const [sheetOpen, setSheetOpen] = createSignal(false);
  const [dirty, setDirty] = createSignal(false);
  const [created, setCreated] = createSignal<{ staff: StaffMember; password: string } | null>(null);
  let requestSheetClose: () => void = () => setSheetOpen(false);

  const activeAdmins = () =>
    staff().filter((s) => s.role === 'admin' && s.status === 'active').length;
  const isLastAdmin = (s: StaffMember) =>
    s.role === 'admin' && s.status === 'active' && activeAdmins() <= 1;

  async function run(action: () => Promise<unknown>, success: string) {
    try {
      await action();
      toast.success(success);
      refresh(staff);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  const changeRole = (s: StaffMember, role: StaffRole) => {
    if (role === s.role) return;
    if (role === 'admin') return setConfirm({ kind: 'admin', staff: s });
    void run(() => setStaffRole(s.id, 'staff'), `${s.firstName} is now staff`);
  };

  const startReset = (s: StaffMember) => {
    if (isPhone()) return navigate(`/admin/staff/${s.id}/reset-password`);
    setReset({ staff: s, password: null });
  };

  return (
    <>
      <Title>{pageTitle('Staff')}</Title>
      <PageHeader
        title="Staff"
        description="Who can use the staff desk and admin dashboard."
        back={{ href: '/admin/more', label: 'More', phoneOnly: true }}
        actions={
          <>
            <Button as="a" href="/admin/staff/new" class="h-11 gap-2 rounded-full px-5 lg:hidden">
              <Icon name="plus" class="size-4" /> Add staff
            </Button>
            <Button
              class="hidden h-11 gap-2 rounded-full px-5 lg:inline-flex"
              onClick={() => {
                setCreated(null);
                setDirty(false);
                setSheetOpen(true);
              }}
            >
              <Icon name="plus" class="size-4" /> Add staff
            </Button>
          </>
        }
      />
      <Loading fallback={<LoadingBlock />}>
        <Show when={staff().length} fallback={<EmptyState title="No staff yet" />}>
          <ul class="divide-y divide-border overflow-hidden rounded-[20px] bg-card ring-1 ring-foreground/5">
            <For each={staff()}>
              {(s) => (
                <li class={cn('flex items-start gap-3 p-4', s.status !== 'active' && 'opacity-60')}>
                  <div class="min-w-0 flex-1">
                    <p class="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span class="font-semibold">{fullName(s)}</span>
                      <Show when={s.id === me()?.user.id}>
                        <span class="text-xs text-muted-foreground">(you)</span>
                      </Show>
                      <span class="inline-flex items-center gap-1 text-sm text-muted-foreground">
                        <Show when={s.role === 'admin'}>
                          <Icon name="shield" class="size-4" />
                        </Show>
                        {s.role === 'admin' ? 'Admin' : 'Staff'}
                      </span>
                      <StatusPill staff={s} />
                    </p>
                    <p class="truncate text-sm text-muted-foreground" title={s.email}>
                      {s.email}
                    </p>
                    <p class="mt-1 text-xs text-muted-foreground">
                      Last active {s.lastLoginAt ? formatDateTime(s.lastLoginAt) : 'never'}
                    </p>
                    <ul class="mt-1 grid gap-0.5 text-xs text-muted-foreground">
                      <Show when={s.createdBy}>
                        {(by) => (
                          <li>
                            {s.role === 'admin' && !madeAdminLater(s)
                              ? 'Added as admin by'
                              : 'Added by'}{' '}
                            {by().name} · {formatDate(s.createdAt)}
                          </li>
                        )}
                      </Show>
                      <Show when={madeAdminLater(s) && s.roleSetBy}>
                        {(by) => (
                          <li>
                            Made admin by {by().name} on {formatDate(s.roleSetAt)}
                          </li>
                        )}
                      </Show>
                      <Show when={s.status !== 'active' && s.deactivatedBy}>
                        {(by) => (
                          <li>
                            Removed by {by().name} · {formatDate(s.deactivatedAt)}
                          </li>
                        )}
                      </Show>
                    </ul>
                    <Show when={isLastAdmin(s) && s.id !== me()?.user.id}>
                      <p class="mt-1 text-xs font-medium">At least one admin is needed.</p>
                    </Show>
                  </div>
                  <Show when={s.id !== me()?.user.id}>
                    <RowMenu
                      staff={s}
                      lastAdmin={isLastAdmin(s)}
                      onRole={(role) => changeRole(s, role)}
                      onReset={() => startReset(s)}
                      onRemove={() => setConfirm({ kind: 'remove', staff: s })}
                      onRestore={() =>
                        void run(() => reactivateStaff(s.id), `${s.firstName}'s access is restored`)
                      }
                    />
                  </Show>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </Loading>

      <Dialog open={confirm() !== null} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <Show when={confirm()}>
            {(c) => (
              <>
                <DialogHeader>
                  <DialogTitle>
                    {c().kind === 'admin'
                      ? `Make ${fullName(c().staff)} an admin?`
                      : `Remove ${fullName(c().staff)}'s access?`}
                  </DialogTitle>
                  <DialogDescription>
                    {c().kind === 'admin'
                      ? "They'll be able to manage plans, approvals, the door code and staff."
                      : "They're signed out now and can't sign in. You can restore it later."}
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button
                    variant="outline"
                    class="h-12 rounded-full px-6"
                    onClick={() => setConfirm(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant={c().kind === 'remove' ? 'destructive' : 'default'}
                    class="h-12 rounded-full px-6"
                    onClick={async () => {
                      const { kind, staff: s } = c();
                      await run(
                        () =>
                          kind === 'admin' ? setStaffRole(s.id, 'admin') : deactivateStaff(s.id),
                        kind === 'admin'
                          ? `${s.firstName} is now an admin`
                          : `${s.firstName}'s access is removed`,
                      );
                      setConfirm(null);
                    }}
                  >
                    {c().kind === 'admin' ? 'Make admin' : 'Remove access'}
                  </Button>
                </DialogFooter>
              </>
            )}
          </Show>
        </DialogContent>
      </Dialog>

      <Dialog
        open={reset() !== null}
        onOpenChange={(o) => !o && !reset()?.password && setReset(null)}
      >
        <DialogContent showCloseButton={!reset()?.password}>
          <Show when={reset()}>
            {(r) => (
              <Show
                when={r().password}
                fallback={
                  <>
                    <DialogHeader>
                      <DialogTitle>Reset {fullName(r().staff)}'s password?</DialogTitle>
                      <DialogDescription>
                        Their current password stops working and they're signed out everywhere.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <Button
                        variant="outline"
                        class="h-12 rounded-full px-6"
                        onClick={() => setReset(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        class="h-12 rounded-full px-6"
                        onClick={async () => {
                          try {
                            const res = await resetStaffPassword(r().staff.id);
                            setReset({ staff: r().staff, password: res.temporaryPassword });
                            refresh(staff);
                          } catch (err) {
                            toast.error(errorMessage(err));
                          }
                        }}
                      >
                        Reset password
                      </Button>
                    </DialogFooter>
                  </>
                }
              >
                {(pw) => (
                  <>
                    <DialogTitle class="sr-only">
                      New password for {fullName(r().staff)}
                    </DialogTitle>
                    <OneTimePassword
                      kind="reset"
                      name={fullName(r().staff)}
                      firstName={r().staff.firstName}
                      password={pw()}
                      onDone={() => setReset(null)}
                    />
                  </>
                )}
              </Show>
            )}
          </Show>
        </DialogContent>
      </Dialog>

      <SideSheet
        open={sheetOpen()}
        title={created() ? 'Staff account created' : 'Add staff'}
        description={created() ? undefined : "They'll get a one-time password to sign in with."}
        dirty={dirty() && !created()}
        confirmText="Discard this account?"
        onClose={() => {
          setSheetOpen(false);
          setCreated(null);
        }}
        closeRef={(fn) => (requestSheetClose = fn)}
      >
        <Show
          when={created()}
          fallback={
            <div class="flex min-h-0 flex-1 flex-col" onInput={() => setDirty(true)}>
              <StaffForm
                variant="sheet"
                onCancel={() => requestSheetClose()}
                onCreated={(s, pw) => {
                  setCreated({ staff: s, password: pw });
                  refresh(staff);
                }}
              />
            </div>
          }
        >
          {(c) => (
            <div class="overflow-y-auto px-6 py-6">
              <OneTimePassword
                kind="created"
                name={fullName(c().staff)}
                firstName={c().staff.firstName}
                password={c().password}
                onDone={() => {
                  setSheetOpen(false);
                  setCreated(null);
                }}
              />
            </div>
          )}
        </Show>
      </SideSheet>
    </>
  );
}

const madeAdminLater = (s: StaffMember) =>
  s.role === 'admin' &&
  !!s.roleSetAt &&
  new Date(s.roleSetAt).getTime() - new Date(s.createdAt).getTime() > 5_000;

function StatusPill(props: { staff: StaffMember }) {
  const label = () =>
    props.staff.status !== 'active'
      ? 'Access removed'
      : props.staff.mustChangePassword
        ? 'Must set password'
        : 'Active';
  const tone = () =>
    props.staff.status !== 'active'
      ? 'bg-neutral/12 text-neutral'
      : props.staff.mustChangePassword
        ? 'bg-warning/20 text-on-warning'
        : 'bg-success/12 text-success';
  return (
    <span
      class={cn('inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold', tone())}
    >
      {label()}
    </span>
  );
}

function RowMenu(props: {
  staff: StaffMember;
  lastAdmin: boolean;
  onRole: (role: StaffRole) => void;
  onReset: () => void;
  onRemove: () => void;
  onRestore: () => void;
}) {
  const removed = () => props.staff.status !== 'active';
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        class="inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-secondary"
        aria-label={`Actions for ${fullName(props.staff)}`}
      >
        <Icon name="more" class="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent class="w-72">
        <Show
          when={!removed()}
          fallback={
            <DropdownMenuItem onClick={() => props.onRestore()}>Restore access</DropdownMenuItem>
          }
        >
          <For each={roleOptions.filter((r) => !(props.lastAdmin && r.value === 'staff'))}>
            {(r) => (
              <DropdownMenuItem
                onClick={() => props.onRole(r.value)}
                class="items-start gap-2 py-2"
              >
                <span class="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center">
                  <Show when={props.staff.role === r.value}>
                    <Icon name="check" class="size-4" />
                  </Show>
                </span>
                <span>
                  <span class="block font-medium">{r.label}</span>
                  <span class="block text-xs text-muted-foreground">{r.description}</span>
                </span>
              </DropdownMenuItem>
            )}
          </For>
          <Show when={props.lastAdmin}>
            <p class="px-2 py-1.5 text-xs text-muted-foreground">At least one admin is needed.</p>
          </Show>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => props.onReset()}>Reset password</DropdownMenuItem>
          <Show when={!props.lastAdmin}>
            <DropdownMenuItem variant="destructive" onClick={() => props.onRemove()}>
              Remove access
            </DropdownMenuItem>
          </Show>
        </Show>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function Staff() {
  return (
    <RoleGuard roles={['admin']}>
      <StaffPage />
    </RoleGuard>
  );
}
