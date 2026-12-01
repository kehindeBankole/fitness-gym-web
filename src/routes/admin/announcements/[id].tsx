import { Title } from '@solidjs/meta';
import { RoleGuard } from '~/components/app/role-guard';
import { useNavigate, useParams } from '@solidjs/router';
import { createMemo, createSignal, For, Loading, Show } from 'solid-js';
import { toast } from 'solid-sonner';
import { Field, inputClass, LoadingBlock, PageHeader, Panel } from '~/components/app/common';
import { RichText } from '~/components/app/rich-text';
import { Icon } from '~/components/icons';
import { Button } from '~/components/ui/button';
import { deleteAnnouncement, getAnnouncement, saveAnnouncement } from '~/lib/data';
import type { Announcement, AnnouncementStatus } from '~/lib/data/types';
import { errorMessage } from '~/lib/format';
import { pageTitle } from '~/lib/gym';
import { htmlToText } from '~/lib/sanitize';
import { cn } from '~/lib/utils';

const blank = {
  id: undefined,
  title: '',
  bodyHtml: '',
  coverImageUrl: null,
  pinned: false,
  emailMembers: false,
  status: 'draft',
  publishAt: null,
} as const;

function AnnouncementEditorContent() {
  const params = useParams<{ id: string }>();
  const existing = createMemo(() =>
    params.id === 'new' ? Promise.resolve(null) : getAnnouncement(params.id),
  );
  return (
    <>
      <Loading fallback={<LoadingBlock />}>
        <Editor initial={existing()} />
      </Loading>
    </>
  );
}

function toLocalInput(iso: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function Editor(props: { initial: Announcement | null }) {
  const navigate = useNavigate();
  const start = () => props.initial ?? blank;
  const [title, setTitle] = createSignal<string>(() => start().title);
  const [body, setBody] = createSignal<string>(() => start().bodyHtml);
  const [cover, setCover] = createSignal<string | null>(() => start().coverImageUrl);
  const [pinned, setPinned] = createSignal<boolean>(() => start().pinned);
  const [email, setEmail] = createSignal<boolean>(() => start().emailMembers);
  const [when, setWhen] = createSignal<'now' | 'later'>(() =>
    start().status === 'scheduled' ? 'later' : 'now',
  );
  const [publishAt, setPublishAt] = createSignal(() => toLocalInput(start().publishAt));
  const [busy, setBusy] = createSignal(false);
  const published = () => props.initial?.status === 'published';

  async function save(status: AnnouncementStatus) {
    if (!title().trim()) return toast.error('Add a title.');
    if (!htmlToText(body()).trim()) return toast.error('Write something in the post.');
    if (status === 'scheduled' && !publishAt()) return toast.error('Pick when it goes out.');
    setBusy(true);
    try {
      await saveAnnouncement({
        id: props.initial?.id,
        title: title().trim(),
        bodyHtml: body(),
        coverImageUrl: cover(),
        pinned: pinned(),
        emailMembers: email(),
        status,
        publishAt: status === 'scheduled' ? new Date(publishAt()).toISOString() : null,
      });
      toast.success(
        status === 'published' ? 'Published' : status === 'scheduled' ? 'Scheduled' : 'Draft saved',
      );
      navigate('/admin/announcements');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Title>{pageTitle(props.initial ? 'Edit post' : 'New post')}</Title>
      <PageHeader
        title={props.initial ? 'Edit post' : 'New post'}
        back={{ href: '/admin/announcements', label: 'Announcements' }}
      />
      <div class="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Panel>
          <div class="grid gap-5">
            <Field label="Title" for="title">
              <input
                id="title"
                value={title()}
                onInput={(e) => setTitle(e.currentTarget.value)}
                class={inputClass}
              />
            </Field>
            <div class="grid gap-1.5">
              <span id="body-label" class="text-[13px] leading-[18px] font-medium">
                Post
              </span>
              <RichText
                id="body"
                labelledBy="body-label"
                initial={start().bodyHtml}
                onChange={setBody}
              />
            </div>
            <div class="grid gap-1.5">
              <span class="text-[13px] leading-[18px] font-medium">
                Cover photo <span class="font-normal text-muted-foreground">(optional)</span>
              </span>
              <Show
                when={cover()}
                fallback={
                  <label class="flex h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-input border border-dashed border-input text-sm text-muted-foreground hover:bg-secondary/40">
                    <Icon name="camera" class="size-6" /> Add a photo
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      class="sr-only"
                      onChange={(e) => {
                        const f = e.currentTarget.files?.[0];
                        if (f) setCover(URL.createObjectURL(f));
                      }}
                    />
                  </label>
                }
              >
                {(src) => (
                  <div class="relative">
                    <img
                      src={src()}
                      alt="Cover"
                      class="aspect-[2/1] w-full rounded-input object-cover"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      class="absolute top-2 right-2 rounded-full"
                      onClick={() => setCover(null)}
                    >
                      Remove
                    </Button>
                  </div>
                )}
              </Show>
            </div>
          </div>
        </Panel>

        <div class="grid content-start gap-4">
          <Panel title="Options">
            <div class="grid gap-4">
              <Toggle
                label="Pin to top"
                hint="Shows first in the feed."
                checked={pinned()}
                onChange={setPinned}
              />
              <Toggle
                label="Email active members"
                hint={
                  published()
                    ? 'Already sent when it was published. Edits are not re-sent.'
                    : 'Sent once, when the post goes out.'
                }
                checked={email()}
                disabled={published()}
                onChange={setEmail}
              />
            </div>
          </Panel>
          <Panel title="Publish">
            <Show
              when={!published()}
              fallback={
                <Button
                  class="h-12 w-full rounded-full"
                  disabled={busy()}
                  onClick={() => void save('published')}
                >
                  Save changes
                </Button>
              }
            >
              <div class="grid grid-cols-2 gap-2" role="radiogroup" aria-label="When">
                <For each={['now', 'later'] as const}>
                  {(w) => (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={when() === w ? 'true' : 'false'}
                      onClick={() => setWhen(w)}
                      class={cn(
                        'h-11 rounded-full text-sm font-medium ring-1 ring-border',
                        when() === w
                          ? 'bg-primary text-primary-foreground ring-primary'
                          : 'bg-card hover:bg-secondary',
                      )}
                    >
                      {w === 'now' ? 'Now' : 'Schedule'}
                    </button>
                  )}
                </For>
              </div>
              <Show when={when() === 'later'}>
                <div class="mt-3">
                  <Field label="Goes out at" for="publishAt">
                    <input
                      id="publishAt"
                      type="datetime-local"
                      value={publishAt()}
                      onInput={(e) => setPublishAt(e.currentTarget.value)}
                      class={inputClass}
                    />
                  </Field>
                </div>
              </Show>
              <div class="mt-4 grid gap-2">
                <Button
                  class="h-12 rounded-full"
                  disabled={busy()}
                  onClick={() => void save(when() === 'now' ? 'published' : 'scheduled')}
                >
                  {when() === 'now' ? 'Publish now' : 'Schedule post'}
                </Button>
                <Button
                  variant="outline"
                  class="h-12 rounded-full"
                  disabled={busy()}
                  onClick={() => void save('draft')}
                >
                  Save draft
                </Button>
              </div>
            </Show>
            <Show when={props.initial}>
              {(a) => (
                <Button
                  variant="ghost"
                  class="mt-2 h-11 w-full rounded-full text-danger hover:bg-danger/10 hover:text-danger"
                  onClick={async () => {
                    if (!confirm('Delete this post? Members will no longer see it.')) return;
                    await deleteAnnouncement(a().id);
                    toast.success('Post deleted');
                    navigate('/admin/announcements');
                  }}
                >
                  Delete post
                </Button>
              )}
            </Show>
          </Panel>
        </div>
      </div>
    </>
  );
}

function Toggle(props: {
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label
      class={cn(
        'flex cursor-pointer items-start justify-between gap-3',
        props.disabled && 'cursor-not-allowed opacity-60',
      )}
    >
      <span>
        <span class="block text-sm font-medium">{props.label}</span>
        <span class="block text-xs text-muted-foreground">{props.hint}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={props.checked}
        disabled={props.disabled}
        onChange={(e) => props.onChange(e.currentTarget.checked)}
        class="relative mt-0.5 h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full bg-secondary transition-colors before:absolute before:top-1 before:left-1 before:size-5 before:rounded-full before:bg-white before:shadow before:transition-transform checked:bg-primary checked:before:translate-x-5 motion-reduce:transition-none motion-reduce:before:transition-none disabled:cursor-not-allowed"
      />
    </label>
  );
}

export default function AnnouncementEditorPage() {
  return (
    <RoleGuard roles={['admin']}>
      <AnnouncementEditorContent />
    </RoleGuard>
  );
}
