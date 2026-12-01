import { Title } from '@solidjs/meta';
import { RoleGuard } from '~/components/app/role-guard';
import { createMemo, For, Loading, Show } from 'solid-js';
import { EmptyState, LoadingBlock, PageHeader } from '~/components/app/common';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import { ANNOUNCEMENTS_READY, listAnnouncements } from '~/lib/data';
import type { AnnouncementStatus } from '~/lib/data/types';
import { formatDateTime } from '~/lib/format';
import { pageTitle } from '~/lib/gym';
import { cn } from '~/lib/utils';

const statusStyle: Record<AnnouncementStatus, string> = {
  published: 'bg-success/12 text-success',
  scheduled: 'bg-info/12 text-info',
  draft: 'bg-secondary text-secondary-foreground',
};

function AdminAnnouncementsPage() {
  const items = createMemo(() => listAnnouncements(true));
  return (
    <>
      <Title>{pageTitle('Announcements')}</Title>
      <PageHeader
        title="Announcements"
        back={{ href: '/admin/more', label: 'More', phoneOnly: true }}
        description="Posts show in the member app, pinned first."
        actions={
          <Show when={ANNOUNCEMENTS_READY}>
            <Button as="a" href="/admin/announcements/new" class="h-11 gap-2 rounded-full px-5">
              <Icon name="plus" class="size-4" /> New post
            </Button>
          </Show>
        }
      />
      <Loading fallback={<LoadingBlock />}>
        <Show
          when={items().length}
          fallback={
            <EmptyState
              title={ANNOUNCEMENTS_READY ? 'No posts yet' : 'Announcements are coming soon'}
              body={
                ANNOUNCEMENTS_READY ? undefined : 'Posting news to members will be available here.'
              }
            />
          }
        >
          <ul class="divide-y divide-border overflow-hidden rounded-[20px] bg-card ring-1 ring-foreground/5">
            <For each={items()}>
              {(a) => (
                <li>
                  <a
                    href={`/admin/announcements/${a.id}`}
                    class="flex items-center gap-4 p-4 hover:bg-secondary/40"
                  >
                    <Show
                      when={a.coverImageUrl}
                      fallback={
                        <span class="flex size-14 shrink-0 items-center justify-center rounded-input bg-secondary text-muted-foreground">
                          <Icon name="megaphone" />
                        </span>
                      }
                    >
                      {(src) => (
                        <img
                          src={src()}
                          alt=""
                          class="size-14 shrink-0 rounded-input object-cover"
                        />
                      )}
                    </Show>
                    <div class="min-w-0 flex-1">
                      <p class="flex items-center gap-1.5 truncate font-medium">
                        <Show when={a.pinned}>
                          <Icon name="pin" class="size-4 shrink-0" />
                        </Show>
                        {a.title}
                      </p>
                      <p class="text-sm text-muted-foreground">
                        {a.status === 'scheduled'
                          ? `Goes out ${formatDateTime(a.publishAt!)}`
                          : a.status === 'published'
                            ? `Published ${formatDateTime(a.publishedAt!)}`
                            : 'Not published'}
                        {a.emailMembers ? ' · Emailed to members' : ''}
                      </p>
                    </div>
                    <span
                      class={cn(
                        'rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize',
                        statusStyle[a.status],
                      )}
                    >
                      {a.status}
                    </span>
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

export default function AdminAnnouncements() {
  return (
    <RoleGuard roles={['admin']}>
      <AdminAnnouncementsPage />
    </RoleGuard>
  );
}
