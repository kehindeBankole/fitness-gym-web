import { createEffect, createSignal, type Accessor } from 'solid-js';

export function createDebounced<T>(source: Accessor<T>, initial: T, ms = 300): Accessor<T> {
  const [box, setBox] = createSignal<{ v: T }>({ v: initial });
  createEffect(
    () => source(),
    (v) => {
      const t = setTimeout(() => setBox({ v }), ms);
      return () => clearTimeout(t);
    },
  );
  return () => box().v;
}
