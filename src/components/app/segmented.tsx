import type { JSX } from '@solidjs/web';
import { For, Show } from 'solid-js';
import { Icon } from '~/components/icons';
import { cn } from '~/lib/utils';

export type Segment<T extends string> = { value: T; label: string; count?: number };

type SegmentedProps<T extends string> = {
  label: string;
  segments: Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  showCounts?: boolean;
  /** Optional last segment that opens a menu or sheet (e.g. "More ▾"). */
  more?: {
    label: string;
    count?: number;
    selected: boolean;
    onOpen: (anchor: HTMLElement) => void;
  };
  class?: string;
};

const segmentClass = (selected: boolean) =>
  cn(
    'inline-flex h-[38px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[9px] px-3 text-sm whitespace-nowrap transition-[background-color,box-shadow,color] duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40 motion-reduce:transition-none',
    selected
      ? 'bg-card font-semibold text-foreground shadow-[0_1px_3px_rgb(0_0_0/0.08),0_4px_10px_rgb(0_0_0/0.06)]'
      : 'text-muted-foreground hover:text-foreground',
  );

/** iOS-style segmented control: a radio group, arrow keys move between segments. */
export function Segmented<T extends string>(props: SegmentedProps<T>) {
  let track!: HTMLDivElement;

  const onKeyDown: JSX.EventHandler<HTMLDivElement, KeyboardEvent> = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    const items = [...track.querySelectorAll<HTMLButtonElement>('[data-segment]')];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    e.preventDefault();
    const next =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? items.length - 1
          : (i + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length;
    const el = items[next]!;
    el.focus();
    if (el.dataset.value) props.onChange(el.dataset.value as T);
  };

  const anySegmentSelected = () => props.segments.some((s) => s.value === props.value);

  return (
    <div
      ref={track}
      role="radiogroup"
      aria-label={props.label}
      onKeyDown={onKeyDown}
      class={cn(
        'flex w-full items-center gap-0.5 rounded-[12px] border border-border bg-surface-muted p-[3px]',
        props.class,
      )}
    >
      <For each={props.segments}>
        {(s) => {
          const selected = () => s.value === props.value;
          return (
            <button
              type="button"
              role="radio"
              data-segment
              data-value={s.value}
              aria-checked={selected() ? 'true' : 'false'}
              tabindex={
                selected() ||
                (!anySegmentSelected() && !props.more?.selected && s === props.segments[0])
                  ? 0
                  : -1
              }
              onClick={() => props.onChange(s.value)}
              class={segmentClass(selected())}
            >
              {s.label}
              <Show when={props.showCounts && s.count != null}>
                <span class="tabular-nums opacity-70">{s.count}</span>
              </Show>
            </button>
          );
        }}
      </For>
      <Show when={props.more}>
        {(m) => (
          <button
            type="button"
            role="radio"
            data-segment
            aria-checked={m().selected ? 'true' : 'false'}
            aria-haspopup="true"
            tabindex={m().selected ? 0 : -1}
            onClick={(e) => m().onOpen(e.currentTarget)}
            class={segmentClass(m().selected)}
          >
            <span class="truncate">{m().label}</span>
            <Show when={props.showCounts && m().count != null}>
              <span class="tabular-nums opacity-70">{m().count}</span>
            </Show>
            <Icon name="chevronRight" class="size-4 shrink-0 rotate-90" />
          </button>
        )}
      </Show>
    </div>
  );
}
