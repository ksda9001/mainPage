# MainPage

English · [简体中文](README.md)

A Fluent Design 2 portal for organizing, discovering and opening websites. It combines a public directory, single-administrator editor, Cloudflare Worker API, D1 database migrations and static asset packaging.

## Features

- Searchable public directory, category filters, featured sites, tags and external links.
- Single-administrator editor at `/#admin` for adding, updating and deleting directory entries.
- Draft/published states; only published entries appear in the public portal.
- React with Fluent UI, Segoe UI typography, acrylic-inspired header and accessible focus styling.
- Same-origin deployment using Worker Static Assets and Cloudflare D1.

## Local development

Node.js 22 or newer; the existing `.nvmrc` selects Node 24.

```bash
nvm use
npm install
cp .dev.vars.example .dev.vars
npm run db:migrate:local
npm run dev
```

Open Wrangler's local address (normally http://localhost:8787/). Admin: `/#admin`. For frontend-only work, `npm run dev:ui` starts Vite without the Worker API.

The example `.dev.vars` uses placeholders for `ADMIN_USERNAME`, `ADMIN_PASSWORD` and `SESSION_SECRET`. Use a strong local replacement, never commit real secrets, and configure Cloudflare Secrets in production.

## Cloudflare deployment

For a new instance, authenticate with Wrangler, create a D1 database using `npm run db:create`, set the returned database ID in `wrangler.jsonc`, and configure production secrets with the existing scripts `secret:username`, `secret:password`, `secret:session`. `SESSION_SECRET` should be at least 32 random characters; `ADMIN_PASSWORD_HASH` may be used instead of a plaintext password (SHA-256 hex, as supported by this project).

For an existing deployment, do **not** recreate the database. Verify the existing D1 binding and migration state and make a backup before applying remote migrations. After verification, the repository's release sequence is `npm run db:migrate:remote`, `npm run build` and `npm run deploy`.

## Development commands

| Command | Purpose |
| --- | --- |
| `npm test` | Vitest tests |
| `npm run typecheck` | TypeScript checking |
| `npm run build` | Client build and Wrangler dry-run (no publication) |
| `npm run dev` | Local Worker, static assets and API |
| `npm run deploy` | Deploy to Cloudflare Workers (production action) |

## Source layout

- `src/client/` — React + Fluent UI frontend.
- `src/shared/site.ts` — directory data types, validation, filtering and ordering.
- `src/worker/` — API, administrator authentication/session and D1 repository.
- `migrations/` — D1 SQL migrations.
- `wrangler.jsonc` — Worker, Static Assets and D1 configuration.

## References

- [Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/)
- [Cloudflare D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/)
- [Fluent UI React](https://react.fluentui.dev/)

## License

No standalone LICENSE was found; confirm authorization before reuse or redistribution.
