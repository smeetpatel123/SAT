<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Cursor Cloud specific instructions

### Overview

This is a **Next.js 16 monolithic app** (SAT Mastery Platform) — no separate backend services, no Docker.

### Commands

| Action | Command |
|--------|---------|
| Install deps | `npm install` |
| Dev server | `npm run dev` (port 3000) |
| Lint | `npm run lint` (ESLint 9) |
| Type check | `npx tsc --noEmit` |
| Build | `npm run build` |

### Environment variables

A `.env.local` file is required at the workspace root with these keys:
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `OPENAI_API_KEY`, `OPENAI_MODEL_ID`
- `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`
- `NEXT_PUBLIC_APP_URL`

Without real Supabase credentials the app renders but auth-dependent routes (dashboard, API routes) will fail at runtime. The login page UI is fully functional regardless.

### Gotchas

- The middleware file is `proxy.ts` (not `middleware.ts`) — it handles auth guards for `/dashboard` and redirects authenticated users away from `/login`.
- Next.js 16 uses Turbopack by default in dev mode.
- The lockfile is `package-lock.json` — always use `npm` (not pnpm/yarn).
- There are no automated test suites in this codebase currently.
