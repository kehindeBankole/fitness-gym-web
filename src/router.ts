import { pageRoutes } from 'virtual:file-routes';
import { createRouter, intentPreload } from '@solidjs/router';
import { fileRoutes } from '@solidjs/router/fs';
import { routeAllowed } from '~/lib/surface';

export const Router = createRouter({
  routes: fileRoutes(pageRoutes.filter((r) => routeAllowed(r.path))),
  preloadLinks: intentPreload(),
});

export const { paths } = Router;
