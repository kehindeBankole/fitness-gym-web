import { pageTitle } from '~/lib/gym';
import { Title } from '@solidjs/meta';
import type { RouteDefinition } from '@solidjs/router';
import { httpStatus } from '@solidjs/web';

export const route = {
  preload: () => httpStatus(404),
} satisfies RouteDefinition;

export default function NotFound() {
  return (
    <main class="p-6">
      <Title>{pageTitle('Not found')}</Title>
      <h1 class="text-2xl font-semibold">Page not found</h1>
    </main>
  );
}
