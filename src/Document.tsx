import { GYM_NAME } from '~/lib/gym';
import type { ParentProps } from 'solid-js';
import { HydrationScript } from '@solidjs/web';

export default function Document(props: ParentProps) {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
        <title>{GYM_NAME}</title>
        <HydrationScript />
      </head>
      <body class="min-h-dvh bg-background font-sans text-foreground antialiased">
        {props.children}
      </body>
    </html>
  );
}
