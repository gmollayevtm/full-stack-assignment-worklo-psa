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
