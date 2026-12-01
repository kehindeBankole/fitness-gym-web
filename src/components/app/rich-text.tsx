import { For } from 'solid-js';
import { Icon } from '~/components/icons';
import { sanitizeHtml } from '~/lib/sanitize';

type Cmd = { label: string; text: string; run: () => void };

export function RichText(props: {
  id: string;
  initial: string;
  onChange: (html: string) => void;
  labelledBy: string;
}) {
  let el!: HTMLDivElement;
  const exec = (command: string, value?: string) => {
    el.focus();
    document.execCommand(command, false, value);
    props.onChange(sanitizeHtml(el.innerHTML));
  };
  const cmds: Cmd[] = [
    { label: 'Bold', text: 'B', run: () => exec('bold') },
    { label: 'Italic', text: 'I', run: () => exec('italic') },
    { label: 'Bulleted list', text: '•', run: () => exec('insertUnorderedList') },
    { label: 'Numbered list', text: '1.', run: () => exec('insertOrderedList') },
    {
      label: 'Link',
      text: '🔗',
      run: () => {
        const url = prompt('Link address (https:// or mailto:)');
        if (url && /^(https:|mailto:)/i.test(url)) exec('createLink', url);
      },
    },
  ];
  return (
    <div class="overflow-hidden rounded-input border border-input bg-card focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20">
      <div class="flex gap-1 border-b border-border p-1.5" role="toolbar" aria-label="Formatting">
        <For each={cmds}>
          {(c) => (
            <button
              type="button"
              aria-label={c.label}
              title={c.label}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => c.run()}
              class="inline-flex size-10 items-center justify-center rounded-lg text-sm font-semibold hover:bg-secondary"
            >
              {c.text === '🔗' ? <Icon name="tag" class="size-4" /> : c.text}
            </button>
          )}
        </For>
      </div>
      <div
        id={props.id}
        ref={(e) => {
          el = e;
          e.innerHTML = sanitizeHtml(props.initial);
        }}
        contenteditable="true"
        role="textbox"
        aria-multiline="true"
        aria-labelledby={props.labelledBy}
        onInput={() => props.onChange(sanitizeHtml(el.innerHTML))}
        class="min-h-48 px-3.5 py-3 text-base leading-relaxed outline-none [&_li]:ml-5 [&_ol]:list-decimal [&_ul]:list-disc [&_a]:underline [&_p+p]:mt-3"
      />
    </div>
  );
}
