import { Title } from '@solidjs/meta';
import { useParams } from '@solidjs/router';
import { createMemo, Loading, Show } from 'solid-js';
import { LoadingBlock } from '~/components/app/common';
import { Prose } from '~/components/app/prose';
import { Icon } from '~/components/icons';
import { getAnnouncement } from '~/lib/data';
import { formatDate } from '~/lib/format';
import { pageTitle } from '~/lib/gym';

export default function AnnouncementDetail() {
  const params = useParams<{ id: string }>();
  const a = createMemo(() => getAnnouncement(params.id));
  return (
    <>
      <a
        href="/app/announcements"
        class="mb-4 inline-flex h-11 items-center gap-1 text-sm font-medium"
      >
        <Icon name="chevronLeft" class="size-4" /> News
      </a>
      <Loading fallback={<LoadingBlock />}>
        <Title>{pageTitle(a().title)}</Title>
        <article class="overflow-hidden rounded-[20px] bg-card ring-1 ring-foreground/5">
          <Show when={a().coverImageUrl}>
            {(src) => <img src={src()} alt="" class="aspect-[2/1] w-full object-cover" />}
          </Show>
          <div class="p-5">
            <p class="text-sm text-muted-foreground">{formatDate(a().publishedAt)}</p>
            <h1 class="mt-1 mb-4 font-display text-[32px] leading-tight font-bold">{a().title}</h1>
            <Prose html={a().bodyHtml} />
          </div>
        </article>
      </Loading>
    </>
  );
}
