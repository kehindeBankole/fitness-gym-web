import { Title } from '@solidjs/meta';
import { createSignal, Show } from 'solid-js';
import { bigButton, PageHeader, Panel } from '~/components/app/common';
import { walkInResult, WalkInForm } from '~/components/app/walk-in-form';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import type { Member } from '~/lib/data/types';
import { pageTitle } from '~/lib/gym';
import { me } from '~/lib/session';
import { parentHref } from '~/lib/back';

export default function WalkIn() {
  const [created, setCreated] = createSignal<Member | null>(null);
  return (
    <>
      <Title>{pageTitle('Walk-in')}</Title>
      <PageHeader
        title="Walk-in"
        description="Register a new member at the desk."
        back={
          me()?.user.role === 'admin'
            ? { href: parentHref('/admin/members'), label: 'Members', phoneOnly: true }
            : undefined
        }
      />
      <div class="mx-auto max-w-2xl">
        <Show
          when={created()}
          fallback={
            <Panel>
              <WalkInForm variant="page" onCreated={setCreated} />
            </Panel>
          }
        >
          {(m) => (
            <Panel class="text-center">
              <span class="mx-auto inline-flex size-16 items-center justify-center rounded-full bg-success text-white">
                <Icon name="check" class="size-8" stroke-width={2.5} />
              </span>
              <h2 class="mt-4 font-display text-[32px] leading-none font-bold">
                {m().firstName} is registered
              </h2>
              <p class="mt-2 text-muted-foreground">
                Member no. <b class="text-foreground">{m().memberNo}</b>. {walkInResult(m())}
              </p>
              <div class="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
                <Button
                  as="a"
                  href={`/admin/members/${m().id}`}
                  variant="outline"
                  class="h-14 rounded-full px-6"
                >
                  Open profile
                </Button>
                <Button class={bigButton} onClick={() => setCreated(null)}>
                  Register another
                </Button>
              </div>
            </Panel>
          )}
        </Show>
      </div>
    </>
  );
}
