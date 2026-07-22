# Submission — Users Tab (Guvanch Mollayev)

Implemented the **Users** management feature end-to-end: an admin can view, search
and soft-remove the people in their organization, with cursor-based pagination.

## What was built

- **`GET /api/users`** — extended the existing route with **server-side search**
  (`?search=` → `ilike` on name/email) and **keyset (cursor) pagination**
  (`?cursor=`, `?limit=`). Reuses the existing `requireAuthAndPermission` guard
  (`MANAGE_USERS`) and `handleGuardError` error handling.
- **`DELETE /api/users/[userId]`** — soft-removes a user from the organization by
  setting `removed_at` on their **active** `user_roles` rows (profile is never
  deleted). Guarded by `MANAGE_USER_ROLES`. Idempotent (`.is('removed_at', null)`).
- **`/admin/users`** (`app/admin/users/page.tsx`) — the Users table: avatar, name,
  email, role badges; debounced server-side search; **Load more** cursor pagination;
  per-row "more" dropdown → **confirmation dialog** → **optimistic** row removal
  with **rollback + toast** on API failure. Loading / empty / error states included.
  Wrapped in the existing `RoleGuard`.
- **`/admin` hub** — added a "Users" card linking to the feature.
- **`scripts/seed-users.mjs`** — dev-only seed (recreates the `@test.local` demo
  accounts the role-select login expects, plus filler users for testing).

## How to run

```bash
npm install
cp .env.local.template .env.local          # fill Supabase URL + publishable + service_role keys
# Supabase → SQL Editor: run supabase/schema.sql, then supabase/seed-roles.sql
node scripts/seed-users.mjs                 # create demo + test users (password: Test1234!)
npm run dev                                 # http://localhost:3000
```

Log in at `/login` → **SuperAdmin** (`superadmin@test.local`), then open
**/admin → Users** (`/admin/users`).

## Key decisions & trade-offs

- **Server-side search**, not client filtering — the query param drives an `ilike`
  on the DB so it scales past the current page. Input is debounced (350ms) and the
  search term is sanitized (`,()%` stripped) so it can't break PostgREST `.or()`.
- **Keyset pagination over offset** — cursor is the last row's `created_at`
  (`.lt(cursor)`), stable under concurrent inserts/removals and cheaper than
  `OFFSET` on large tables. **Trade-off:** single-column `created_at` cursor assumes
  timestamps are effectively unique; a fully robust cursor would be a composite
  `(created_at, id)` keyset.
- **Only active-role users are listed** — roles are filtered to `removed_at IS NULL`
  and users with zero active roles are hidden, which makes soft-remove visible in the
  list. This filter runs in the API after fetching, so a page may occasionally return
  fewer than `limit` rows; a DB-level inner join on active roles would tighten this.
- **Optimistic remove with rollback** — the row disappears immediately on confirm;
  if the `DELETE` fails, the previous list snapshot is restored and an error toast is
  shown. Keeps the UI responsive without lying about failures.
- **Auth model: guard, then privileged read** — `user_profiles` is RLS-locked to
  `read_own` and `user_roles` to `service_role` only. So the routes first authorize
  the caller (`requireAuthAndPermission`), then run the actual query with the
  service-role client (`createAdminSupabaseClient`) to read/write across the org —
  the same pattern the existing `/api/roles` route uses. Authorization lives in the
  guard, not in RLS, for these admin operations.
- **Reused existing conventions** — `apiFetch`, `RoleGuard`, server guards, the
  shadcn UI kit and `sonner` toasts, to stay consistent with the codebase.

## What I'd do differently / finish next

- Composite `(created_at, id)` cursor + optional column sorting (name/created).
- Push the active-role filter into the SQL query (inner join) for exact page sizes.
- Bulk actions, an "undo" on removal (since it's a reversible soft-delete), and a
  server-driven total/empty-search-state.
- Tests: a couple of Vitest cases for the search/cursor query building and the
  optimistic-rollback reducer.

---

# Worklo — Senior Full-Stack Assignment

Welcome to the Worklo Senior Full-Stack Assignment!

Worklo is a PSA (Professional Services Automation) platform for managing projects, tasks, time tracking, and client relationships. In this exercise you'll extend the existing codebase by building a real feature end-to-end — touching the backend API and frontend UI.

Focus on quality over completeness. Submit what you have when time is up.

If you have any questions, feel free to reach out — we're happy to clarify anything.

## Time Consideration

This assignment is scoped for **2–3 hours**. If you hit that limit, submit what you have and use your README to describe what you'd finish next.

---

## Getting Started

You'll need **Node.js 18+** and a free [Supabase](https://supabase.com) project.

```bash
# 1. Fork this repo and clone your fork
npm install

# 2. Set up environment variables
cp .env.local.template .env.local
# Fill in your Supabase URL and keys in .env.local

# 3. Run the database schema
# → Supabase dashboard → SQL Editor → paste and run supabase/schema.sql

# 4. Start the app
npm run dev   # Next.js on http://localhost:3000
```

**First-time setup**

On first visit you'll be redirected to `/onboarding`:
- Click **Begin Setup**
- Create the superadmin account

---

## Task Overview

Build the **Users tab** under `/admin` so administrators can view, search, and manage the people in their organization.

- Add a users table that displays each user's name, email, avatar, and assigned role(s)
- Add support for filtering the users table via a **Search** input field — search must be server-side, not client-side filtering
- Add support for removing a user from the organization via the "more" icon button dropdown menu — soft-remove only (set `removed_at` on their active `user_roles` rows, do not delete the profile)
- Removing a user must show a confirmation dialog, then **optimistically remove the row** from the UI and roll back if the API call fails
- [Bonus] Add **cursor-based pagination** — not offset — to the users table

---   

## How We Evaluate

- **Backend awareness** — correct use of existing auth guards, error handling, and API patterns
- **Frontend quality** — component structure, loading/error states, UX polish
- **Code quality** — readable, typed, consistent with the existing codebase
- **README** — clear reasoning about decisions and trade-offs

---

## Submission Guidelines

Don't open a PR to this repo. Share your **fork URL**.

In your forked repository, include a README to explain:

- How to run your project
- What you'd improve or do differently if you had more time

Make sure your code runs locally based on the instructions in your README.
