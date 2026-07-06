# MainPage Portal Design

## Goal

Build a Cloudflare-deployable portal website for introducing and linking to other websites. A single administrator can log in online and create, edit, publish, feature, and delete website entries.

## Chosen Approach

Use a React + Vite single-page app for the public portal and admin editor, served by a Cloudflare Worker with Static Assets. Store portal entries in Cloudflare D1 and expose same-origin JSON API routes from the Worker. This keeps hosting, API, and data close together and matches current Cloudflare Workers guidance for static assets with Worker logic.

## Public Experience

The first screen is the actual portal: search, category filters, featured entries, and website cards. Cards show title, URL domain, category, tags, description, featured state, and a favicon or supplied visual asset. Empty states guide the administrator to add entries without turning the page into a marketing landing page.

## Admin Experience

`#admin` opens the admin area. If unauthenticated, it shows a Fluent Design 2 styled login form. After login, the admin sees an editor form and a list of existing entries. The form supports title, URL, description, category, tags, logo URL, screenshot URL, published/draft status, featured flag, and sort order.

## Auth

There is one administrator configured through Cloudflare secrets:

- `ADMIN_USERNAME`
- `ADMIN_PASSWORD` or `ADMIN_PASSWORD_HASH`
- `SESSION_SECRET`

The Worker issues an HttpOnly, Secure, SameSite=Lax signed cookie. No credentials or tokens are stored in source code.

## Data

D1 table `sites` stores normalized website records. Tags are JSON text. `status` controls draft versus public visibility. Indexes cover public listing and admin ordering.

## Deployment

Wrangler config binds:

- static assets from `dist`
- Worker script at `src/worker/index.ts`
- D1 binding `DB`

The repository includes migration files, `.dev.vars.example`, and README deployment steps for creating the D1 database, applying migrations, setting secrets, and deploying.

## Testing

Vitest covers shared validation/filtering and Worker auth primitives. TypeScript and a Wrangler dry-run verify build and deploy bundling.

