import { Portal } from '@solidjs/web';
import { For, onSettled, Show } from 'solid-js';
import { Icon } from '~/components/icons';
import { cn } from '~/lib/utils';

export type FilterOption<T extends string> = { value: T; label: string; count?: number };

/**
 * The "More ▾" list for a segmented control: a menu under the segment on desktop,
 * a bottom sheet on phones. Closes on pick, Esc or outside click.
 */
export function FilterChooser<T extends string>(props: {
  title: string;
  anchor: HTMLElement | null;
  options: FilterOption<T>[];
  value: T;
  phone: boolean;
  onPick: (value: T) => void;
  onClose: () => void;
}) {
  let panel!: HTMLDivElement;
  onSettled(() => {
    (
      panel.querySelector<HTMLElement>('[aria-checked="true"]') ??
      panel.querySelector<HTMLElement>('button')
    )?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        props.onClose();
        props.anchor?.focus();
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const items = [
          ...panel.querySelectorAll<HTMLButtonElement>('button[role="menuitemradio"]'),
        ];
        const i = items.indexOf(document.activeElement as HTMLButtonElement);
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  const rect = () => props.anchor?.getBoundingClientRect();

  return (
    <Portal>
      <div class="fixed inset-0 z-50" onClick={() => props.onClose()}>
        <Show when={props.phone}>
          <div aria-hidden="true" class="absolute inset-0 bg-[#0B0D14]/40" />
        </Show>
        <div
          ref={panel}
          role="menu"
          aria-label={props.title}
          onClick={(e) => e.stopPropagation()}
          class={cn(
            'absolute bg-card shadow-xl ring-1 ring-foreground/10',
            props.phone
              ? 'inset-x-0 bottom-0 rounded-t-[24px] px-2 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]'
              : 'w-64 rounded-[12px] p-1.5',
          )}
          style={
            props.phone
              ? undefined
              : {
                  top: `${(rect()?.bottom ?? 0) + 6}px`,
                  left: `${Math.max(8, (rect()?.right ?? 0) - 256)}px`,
                }
          }
        >
          <Show when={props.phone}>
            <div class="mx-auto mb-2 h-1 w-10 rounded-full bg-border" aria-hidden="true" />
            <p class="px-3 pb-2 text-lg font-semibold">{props.title}</p>
          </Show>
          <For each={props.options}>
            {(o) => (
              <button
                type="button"
                role="menuitemradio"
                aria-checked={o.value === props.value ? 'true' : 'false'}
                onClick={() => props.onPick(o.value)}
                class={cn(
                  'flex w-full items-center gap-3 rounded-[9px] px-3 text-left hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none',
                  props.phone ? 'h-12 text-base' : 'h-10 text-sm',
                )}
              >
                <span class="inline-flex size-4 shrink-0">
                  <Show when={o.value === props.value}>
                    <Icon name="check" class="size-4" />
                  </Show>
                </span>
                <span class="flex-1">{o.label}</span>
                <Show when={o.count != null}>
                  <span class="text-muted-foreground tabular-nums">{o.count}</span>
                </Show>
              </button>
            )}
          </For>
        </div>
      </div>
    </Portal>
  );
}
