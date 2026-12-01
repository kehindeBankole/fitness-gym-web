import { Show } from 'solid-js';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';

export function SetLocationBanner(props: { href?: string; onSetLocation?: () => void }) {
  return (
    <div
      role="alert"
      class="mb-4 flex flex-wrap items-center gap-3 rounded-[20px] bg-warning/20 p-4 text-on-warning"
    >
      <Icon name="alert" class="size-6 shrink-0" />
      <p class="min-w-0 flex-1 text-sm">
        <b>Set the gym location to turn on check-in.</b> Members can't check in at the door until
        you do.
      </p>
      <Show
        when={props.href}
        fallback={
          <Button class="h-10 rounded-full px-4" onClick={() => props.onSetLocation?.()}>
            Set location
          </Button>
        }
      >
        {(href) => (
          <Button as="a" href={href()} class="h-10 rounded-full px-4">
            Set location
          </Button>
        )}
      </Show>
    </div>
  );
}
