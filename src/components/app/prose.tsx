import { sanitizeHtml } from '~/lib/sanitize';

export function Prose(props: { html: string; class?: string }) {
  return (
    <div
      class={[
        'grid gap-3 text-base leading-relaxed [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4 [&_li]:ml-5 [&_ol]:list-decimal [&_strong]:font-semibold [&_ul]:list-disc',
        props.class,
      ]}
      // oxlint-disable-next-line solid/no-innerhtml -- sanitised by DOMPurify with a strict allowlist
      innerHTML={sanitizeHtml(props.html)}
    />
  );
}
