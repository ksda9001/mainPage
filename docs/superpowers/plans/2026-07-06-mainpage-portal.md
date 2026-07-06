# MainPage Portal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Cloudflare Worker hosted portal website with single-admin login and online website-entry editing.

**Architecture:** React + Vite renders the public portal and admin editor. A Cloudflare Worker serves `/api/*`, static assets, session cookies, and D1-backed CRUD. Shared TypeScript modules hold validation and filtering behavior used by both UI and Worker.

**Tech Stack:** React, Fluent UI React v9, Vite, TypeScript, Vitest, Cloudflare Workers Static Assets, Cloudflare D1, Wrangler.

---

### File Structure

- `src/shared/site.ts`: Site types, zod validation, URL/domain helpers, filtering and sorting.
- `src/worker/auth.ts`: Password verification and signed session-cookie helpers.
- `src/worker/site-repository.ts`: D1 row mapping and CRUD statements.
- `src/worker/index.ts`: Worker request router and API handlers.
- `src/client/*`: Fluent Design 2 React app, API client, public portal, admin editor.
- `migrations/0001_initial.sql`: D1 schema and starter records.
- `README.md`: local development and Cloudflare deployment steps.

### Task 1: Shared Data Contract

- [ ] Write failing tests for accepted site input, rejected unsafe URLs, and public filtering.
- [ ] Implement `src/shared/site.ts` with `siteInputSchema`, `normalizeSiteInput`, `deriveDomain`, and `filterAndSortSites`.
- [ ] Run `npm test -- src/shared/site.test.ts` and confirm the tests pass.

### Task 2: Worker Auth

- [ ] Write failing tests for password verification, session signing, expired sessions, and clear-cookie output.
- [ ] Implement `src/worker/auth.ts` using Web Crypto SHA-256/HMAC and HttpOnly cookies.
- [ ] Run `npm test -- src/worker/auth.test.ts` and confirm the tests pass.

### Task 3: D1 API

- [ ] Create D1 migration for `sites` with useful indexes and seed records.
- [ ] Implement `site-repository.ts` for list, get, create, update, delete, and stats.
- [ ] Implement Worker routes for public list, auth, session, logout, and protected admin CRUD.
- [ ] Run `npm run typecheck` after API implementation.

### Task 4: Fluent Design 2 UI

- [ ] Build a FluentProvider-based React app with public portal, search, filters, website cards, and admin navigation.
- [ ] Build login and admin editor views with form validation, save/delete flows, draft/published support, featured support, and responsive layout.
- [ ] Style with Fluent 2 principles: Segoe UI, neutral layered surfaces, accent color, 8px radius, clear focus states, subtle motion, and dense admin workflow.
- [ ] Run `npm run typecheck` after UI implementation.

### Task 5: Cloudflare Deployment Readiness

- [ ] Add `wrangler.jsonc` with Static Assets, Worker entry, D1 binding, and SPA fallback.
- [ ] Add README instructions for D1 creation, migration, secrets, local development, and deploy.
- [ ] Run `npm test`, `npm run typecheck`, and `npm run build`.
- [ ] Commit and push to `https://github.com/ksda9001/mainPage.git`.

