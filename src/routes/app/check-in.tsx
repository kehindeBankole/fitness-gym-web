import { Title } from '@solidjs/meta';
import { useNavigate, useSearchParams } from '@solidjs/router';
import { createEffect, createSignal, Match, onSettled, Switch } from 'solid-js';
import { bigButton } from '~/components/app/common';
import { LivePass } from '~/components/check-in/live-pass';
import { QrScanner } from '~/components/check-in/qr-scanner';
import { refusals, StatusScreen } from '~/components/check-in/result-screens';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import { checkIn, locationPermission, type CheckInOutcome } from '~/lib/check-in/check-in';
import { extractDoorCode } from '~/lib/check-in/door-code';
import type { CheckInResponse } from '~/lib/check-in/types';
import { pageTitle } from '~/lib/gym';
import { me } from '~/lib/session';
import { cn } from '~/lib/utils';

type State =
  | { kind: 'idle' }
  | { kind: 'scanning' }
  | { kind: 'explain-location'; code: string }
  | { kind: 'checking' }
  | { kind: 'ask-staff' }
  | CheckInOutcome;

const DEFAULT_RADIUS_M = 100;

export default function CheckIn() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams<{ code: string }>();
  const [state, setState] = createSignal<State>({ kind: 'idle' });

  const doorCode = () => (typeof params.code === 'string' ? extractDoorCode(params.code) : null);
  const member = () => me()?.member ?? null;
  const ms = () => member()?.currentMembership ?? null;

  async function start(code: string) {
    const permission = await locationPermission();
    if (permission === 'granted') return run(code);
    setState(
      permission === 'denied'
        ? { kind: 'location', failure: 'denied' }
        : { kind: 'explain-location', code },
    );
  }

  async function run(code: string) {
    setState({ kind: 'checking' });
    setState(await checkIn(code));
  }

  const retry = () => {
    const code = doorCode();
    if (code) void start(code);
    else setState({ kind: 'scanning' });
  };
  const scanAgain = () => {
    setParams({ code: undefined });
    setState({ kind: 'scanning' });
  };
  const done = () => navigate('/app');
  const askStaff = () => setState({ kind: 'ask-staff' });

  createEffect(
    () => doorCode(),
    (code) => {
      if (code) void start(code);
      else setState({ kind: 'scanning' });
    },
  );

  const s = () => state();
  const as = <K extends State['kind']>(k: K) => {
    const v = s();
    return v.kind === k ? (v as Extract<State, { kind: K }>) : false;
  };
  const result = () => {
    const r = as('result');
    return r ? r.data : null;
  };
  const passResult = () => {
    const d = result();
    return d && (d.result === 'granted' || d.result === 'duplicate') ? d : null;
  };
  const refusedReason = () => {
    const d = result();
    if (!d || passResult()) return null;
    return d.reason ?? (d.result === 'invalid' ? 'invalid_code' : 'no_membership');
  };

  return (
    <main class="mx-auto flex min-h-dvh max-w-lg flex-col bg-surface-muted px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <Title>{pageTitle('Check in')}</Title>
      <Switch>
        <Match when={s().kind === 'scanning'}>
          <QrScanner onCode={(code) => setParams({ code })} onClose={done} />
        </Match>

        <Match when={as('explain-location')}>
          {(st) => (
            <StatusScreen
              tone="neutral"
              icon="mapPin"
              headline="Turn on location"
              message="We only use your location to confirm you're at the gym entrance. We don't track you."
              primary={{ label: 'Allow location', onClick: () => void run(st().code) }}
              secondary={{ label: 'Ask staff to check me in', onClick: askStaff }}
            />
          )}
        </Match>

        <Match when={as('location')}>
          {(st) => (
            <StatusScreen
              tone="neutral"
              icon="mapPin"
              headline={st().failure === 'denied' ? 'Location is off' : "Can't get your location"}
              message={
                st().failure === 'denied'
                  ? 'Check-in needs your location. Turn it on for this site, then try again.'
                  : 'Your phone could not find your location. Move closer to the entrance and try again.'
              }
              primary={{ label: 'Try again', onClick: retry }}
              secondary={{ label: 'Ask staff to check me in', onClick: askStaff }}
            >
              <ol
                class={cn(
                  'mt-6 grid w-full max-w-xs gap-2 rounded-input bg-card p-4 text-left text-sm',
                  st().failure !== 'denied' && 'hidden',
                )}
              >
                <li>
                  <b>iPhone:</b> Settings → Privacy &amp; Security → Location Services → Safari →
                  While Using.
                </li>
                <li>
                  <b>Android:</b> tap the icon left of the address bar → Permissions → Location →
                  Allow.
                </li>
              </ol>
            </StatusScreen>
          )}
        </Match>

        <Match when={s().kind === 'checking'}>
          <section
            class="flex min-h-[70dvh] flex-col items-center justify-center text-center"
            role="status"
          >
            <span class="size-14 animate-spin rounded-full border-4 border-secondary border-t-primary motion-reduce:animate-none" />
            <h1 class="mt-6 font-display text-[32px] leading-none font-bold">Checking you in…</h1>
            <p class="mt-2 text-muted-foreground">Confirming your code and location.</p>
          </section>
        </Match>

        <Match when={passResult()}>
          {(d) => (
            <>
              <LivePass
                data={d()}
                memberNo={member()?.memberNo ?? null}
                planName={ms()?.planName ?? null}
              />
              <Button variant="outline" class={cn(bigButton, 'mt-auto sm:w-full')} onClick={done}>
                Done
              </Button>
            </>
          )}
        </Match>

        <Match when={refusedReason()}>
          {(reason) => {
            const r = () => refusals[reason()];
            return (
              <StatusScreen
                tone={r().tone}
                icon={r().icon}
                headline={r().headline}
                message={r().message({
                  endsAt:
                    (result() as CheckInResponse).member?.membershipEndsAt ?? ms()?.endsAt ?? null,
                  frozenUntil: ms()?.frozenUntil ?? null,
                  radiusM: (result() as CheckInResponse).location?.radiusM ?? DEFAULT_RADIUS_M,
                })}
                primary={
                  r().action === 'scan'
                    ? { label: 'Scan again', onClick: scanAgain }
                    : r().action === 'retry'
                      ? { label: 'Try again', onClick: retry }
                      : r().action === 'plan'
                        ? { label: 'Choose a plan', onClick: () => navigate('/app/plan') }
                        : { label: 'Done', onClick: done }
                }
                secondary={{ label: 'Ask staff to check me in', onClick: askStaff }}
              />
            );
          }}
        </Match>

        <Match when={s().kind === 'not-ready'}>
          <StatusScreen
            tone="neutral"
            icon="mapPin"
            headline="Check-in isn't ready yet"
            message="The gym is still setting up door check-in. Ask the front desk to check you in."
            primary={{ label: 'Done', onClick: done }}
            secondary={{ label: 'Ask staff to check me in', onClick: askStaff }}
          />
        </Match>

        <Match when={as('too-many')}>
          {(st) => (
            <HoldOn seconds={st().retryAfterSeconds} onRetry={retry} onAskStaff={askStaff} />
          )}
        </Match>

        <Match when={s().kind === 'error'}>
          <StatusScreen
            tone="neutral"
            icon="alert"
            headline="Couldn't check you in"
            message="Check your internet connection and try again."
            primary={{ label: 'Try again', onClick: retry }}
            secondary={{ label: 'Ask staff to check me in', onClick: askStaff }}
          />
        </Match>

        <Match when={s().kind === 'ask-staff'}>
          <StatusScreen
            tone="info"
            icon="userCheck"
            headline="Show this to staff"
            message="Staff can check you in at the desk with your member number."
            primary={{ label: 'Done', onClick: done }}
          >
            <div class="mt-6 w-full max-w-xs rounded-[20px] bg-card p-5">
              <p class="font-display text-3xl font-bold">
                {member()?.firstName} {member()?.lastName}
              </p>
              <p class="mt-2 text-sm text-muted-foreground">Member no.</p>
              <p class="font-display text-[44px] leading-none font-bold tracking-wide tabular-nums">
                {member()?.memberNo}
              </p>
            </div>
          </StatusScreen>
        </Match>
      </Switch>
      <a href="/app" class="sr-only focus:not-sr-only">
        <Icon name="chevronLeft" /> Back to home
      </a>
    </main>
  );
}

function HoldOn(props: { seconds: number; onRetry: () => void; onAskStaff: () => void }) {
  const [left, setLeft] = createSignal(() => props.seconds);
  onSettled(() => {
    const t = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000);
    return () => clearInterval(t);
  });
  return (
    <StatusScreen
      tone="neutral"
      icon="clock"
      headline="Hold on a moment"
      message="Wait a few seconds, then try again."
      primary={{
        label: left() > 0 ? `Try again in ${left()} s` : 'Try again',
        disabled: left() > 0,
        onClick: () => props.onRetry(),
      }}
      secondary={{ label: 'Ask staff to check me in', onClick: () => props.onAskStaff() }}
    />
  );
}
