import { useLocation } from '@solidjs/router';
import { createEffect, onSettled } from 'solid-js';

const urlKey = (path: string) => `gym.back.url:${path}`;
const scrollKey = (path: string) => `gym.back.scroll:${path}`;

const read = (k: string) => {
  try {
    return sessionStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    sessionStorage.setItem(k, v);
  } catch {
    /* private mode */
  }
};

/** On a parent page: remember its filters (URL) and scroll so "Back" returns to the same view. */
export function rememberAsParent(path: string) {
  const location = useLocation();
  createEffect(
    () => location.pathname + location.search,
    (url) => {
      if (location.pathname === path) write(urlKey(path), url);
    },
  );
  onSettled(() => () => write(scrollKey(path), String(window.scrollY)));
}

/** Call once the parent's list has rendered. */
export function restoreParentScroll(path: string) {
  const y = Number(read(scrollKey(path)));
  if (y > 0) requestAnimationFrame(() => window.scrollTo(0, y));
  write(scrollKey(path), '0');
}

export const parentHref = (path: string) => read(urlKey(path)) ?? path;
