import { Portal, type JSX } from '@solidjs/web';
import { createEffect, createSignal, onSettled, Show } from 'solid-js';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';

const ENTER_MS = 300;
const EXIT_MS = 240;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

type SideSheetProps = {
  open: boolean;
  title: string;
  description?: string;
  /** Unsaved input: closing asks first. */
  dirty?: boolean;
  confirmText?: string;
  onClose: () => void;
  /** Receives the sheet's close request (asks first when dirty), e.g. for a Cancel button. */
  closeRef?: (requestClose: () => void) => void;
  children: JSX.Element;
};

/** Desktop side sheet: slides in from the right over a scrim, traps focus, closes on ×/Esc/scrim. */
export function SideSheet(props: SideSheetProps) {
  const [mounted, setMounted] = createSignal(false);
  const [visible, setVisible] = createSignal(false);
  const [confirming, setConfirming] = createSignal(false);
  let returnFocus: HTMLElement | null = null;

  createEffect(
    () => props.open,
    (open) => {
      if (open) {
        returnFocus = document.activeElement as HTMLElement | null;
        setConfirming(false);
        setMounted(true);
        requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
      } else if (mounted()) {
        setVisible(false);
        const t = setTimeout(
          () => {
            setMounted(false);
            returnFocus?.focus();
          },
          reducedMotion() ? 0 : EXIT_MS,
        );
        return () => clearTimeout(t);
      }
    },
  );

  const requestClose = () => {
    if (props.dirty && !confirming()) return setConfirming(true);
    props.onClose();
  };
  onSettled(() => props.closeRef?.(requestClose));

  return (
    <Show when={mounted()}>
      <Portal>
        <SheetBody
          {...props}
          visible={visible()}
          confirming={confirming()}
          onRequestClose={requestClose}
          onKeepEditing={() => setConfirming(false)}
        />
      </Portal>
    </Show>
  );
}

function SheetBody(
  props: SideSheetProps & {
    visible: boolean;
    confirming: boolean;
    onRequestClose: () => void;
    onKeepEditing: () => void;
  },
) {
  let panel!: HTMLDivElement;
  onSettled(() => {
    const first = panel.querySelector<HTMLElement>('input:not([type="file"]), select, textarea');
    first?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        props.onRequestClose();
      }
      if (e.key !== 'Tab') return;
      const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => el.offsetParent,
      );
      if (!items.length) return;
      const firstEl = items[0]!;
      const lastEl = items[items.length - 1]!;
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  });

  const timing = () =>
    props.visible
      ? `${ENTER_MS}ms cubic-bezier(0.23, 1, 0.32, 1)`
      : `${EXIT_MS}ms cubic-bezier(0.23, 1, 0.32, 1)`;

  return (
    <div class="fixed inset-0 z-50">
      <div
        aria-hidden="true"
        class="absolute inset-0 bg-[#0B0D14]/40 motion-reduce:!transition-none"
        style={{ opacity: props.visible ? 1 : 0, transition: `opacity ${timing()}` }}
        onClick={() => props.onRequestClose()}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="side-sheet-title"
        class="absolute top-0 right-0 flex h-dvh w-[560px] max-w-full flex-col rounded-l-[24px] bg-card shadow-2xl will-change-transform motion-reduce:!transition-none"
        style={{
          transform: props.visible ? 'translateX(0)' : 'translateX(100%)',
          transition: `transform ${timing()}`,
        }}
      >
        <div class="flex items-start justify-between gap-4 border-b border-border px-6 py-5">
          <div>
            <h2 id="side-sheet-title" class="text-xl font-semibold">
              {props.title}
            </h2>
            <Show when={props.description}>
              <p class="mt-1 text-sm text-muted-foreground">{props.description}</p>
            </Show>
          </div>
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label="Close"
            onClick={() => props.onRequestClose()}
          >
            <Icon name="x" class="size-5" />
          </Button>
        </div>
        {props.children}
        <Show when={props.confirming}>
          <div
            role="alertdialog"
            aria-labelledby="side-sheet-discard"
            class="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-warning/15 px-6 py-4"
          >
            <p id="side-sheet-discard" class="text-sm font-medium">
              {props.confirmText ?? 'Discard your changes?'}
            </p>
            <div class="flex gap-2">
              <Button
                variant="outline"
                class="h-11 rounded-full px-5"
                ref={(el) => queueMicrotask(() => el.focus())}
                onClick={() => props.onKeepEditing()}
              >
                Keep editing
              </Button>
              <Button
                variant="destructive"
                class="h-11 rounded-full px-5"
                onClick={() => props.onClose()}
              >
                Discard
              </Button>
            </div>
          </div>
        </Show>
      </div>
    </div>
  );
}
