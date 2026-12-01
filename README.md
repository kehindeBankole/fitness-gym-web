# Fitness Gym web

Member app, staff desk and admin dashboard for Fitness Gym. SolidJS 2, Solid UI, Tailwind v4, Vite.

## Develop

```sh
bun install
bun dev            # http://localhost:3000, API at VITE_API_URL (default http://localhost:3001)
```

## Scripts

| Command | What it does |
| --- | --- |
| `bun dev` | Dev server |
| `bun run build` | Production build to `dist/client` |
| `bun run build:staging` | Build against the staging API (`.env.staging`) |
| `bun run test` | Unit tests (Vitest) |
| `bun run lint` | Lint (oxlint) |

## Deploy

One codebase, two Cloudflare Pages projects. `VITE_SURFACE` picks which routes a build serves:

| Project | `VITE_SURFACE` | Routes |
| --- | --- | --- |
| `fitness-gym-web` | `member` | `/app`, `/signup`, `/login` |
| `fitness-gym-admin` | `admin` | `/admin`, `/login` |

Both run `bun run build:staging` and serve `dist/client`. `public/_redirects` sends every route to `index.html`. Leave `VITE_SURFACE` unset locally to get both.
