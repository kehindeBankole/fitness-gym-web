import { Title } from '@solidjs/meta';
import { createMemo, For, Loading, Show } from 'solid-js';
import { EmptyState, LoadingBlock } from '~/components/app/common';
import { Icon } from '~/components/icons';
import { listAnnouncements } from '~/lib/data';
import { formatDate } from '~/lib/format';
import { pageTitle } from '~/lib/gym';
import { htmlToText } from '~/lib/sanitize';

export default function AnnouncementsFeed() {
  const items = createMemo(() => listAnnouncements());
  return (
    <>
      <Title>{pageTitle('News')}</Title>
      <h1 class="mt-2 mb-5 font-display text-[40px] leading-none font-bold">News</h1>
      <Loading fallback={<LoadingBlock />}>
        <Show
          when={items().length}
          fallback={<EmptyState title="No news yet" body="Gym updates will show up here." />}
        >
          <ul class="grid gap-3">
            <For each={items()}>
              {(a) => (
                <li>
                  <a
                    href={`/app/announcements/${a.id}`}
                    class="block overflow-hidden rounded-[20px] bg-card ring-1 ring-foreground/5 transition-colors hover:bg-secondary/40"
                  >
                    <Show when={a.coverImageUrl}>
                      {(src) => (
                        <img
                          src={src()}
                          alt=""
                          loading="lazy"
                          class="aspect-[2/1] w-full object-cover"
                        />
                      )}
                    </Show>
                    <div class="p-4">
                      <p class="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Show when={a.pinned}>
                          <span class="inline-flex items-center gap-1 rounded-full bg-lime px-2 py-0.5 font-semibold text-primary">
                            <Icon name="pin" class="size-3" /> Pinned
                          </span>
                        </Show>
                        {formatDate(a.publishedAt)}
                      </p>
                      <h2 class="mt-1.5 text-lg font-semibold">{a.title}</h2>
                      <p class="mt-1 line-clamp-2 text-sm text-muted-foreground">
                        {htmlToText(a.bodyHtml)}
                      </p>
                    </div>
                  </a>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </Loading>
    </>
  );
}
