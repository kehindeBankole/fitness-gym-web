import { Show } from 'solid-js';
import { Icon } from '~/components/icons';

export const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp';
export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;

export function photoErrorText(status: number | null | undefined) {
  if (status === 413) return 'That photo is too big. Pick one under 10 MB.';
  if (status === 422 || status === 400)
    return "We couldn't read that photo. Try a different JPEG or PNG.";
  return "We couldn't upload that photo. Try again.";
}

type PhotoPickerProps = {
  previewUrl: string | null;
  onPick: (file: File, previewUrl: string) => void;
  error?: string | null;
  busy?: boolean;
  label?: string;
  showPrivacyNote?: boolean;
};

export function PhotoPicker(props: PhotoPickerProps) {
  return (
    <div class="grid gap-2">
      <label class="flex cursor-pointer items-center gap-4">
        <span class="relative inline-flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-muted-foreground ring-1 ring-border">
          <Show when={props.previewUrl} fallback={<Icon name="camera" class="size-7" />}>
            {(url) => <img src={url()} alt="Your photo" class="size-full object-cover" />}
          </Show>
          <Show when={props.busy}>
            <span class="absolute inset-0 flex items-center justify-center bg-white/70">
              <span class="size-6 animate-spin rounded-full border-2 border-secondary border-t-primary motion-reduce:animate-none" />
            </span>
          </Show>
        </span>
        <span class="grid gap-0.5">
          <span class="font-medium">
            {props.previewUrl ? 'Change photo' : (props.label ?? 'Add a photo')}
          </span>
          <span class="text-sm text-muted-foreground">
            A clear photo of your face. JPEG, PNG or WebP, up to 10 MB.
          </span>
        </span>
        <input
          type="file"
          accept={PHOTO_ACCEPT}
          class="sr-only"
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = '';
            if (file) props.onPick(file, URL.createObjectURL(file));
          }}
        />
      </label>
      <Show when={props.error}>
        <p role="alert" class="text-sm text-danger">
          {props.error}
        </p>
      </Show>
      <Show when={props.showPrivacyNote}>
        <p class="text-xs text-muted-foreground">
          We remove location and other hidden data from your photo.
        </p>
      </Show>
    </div>
  );
}
