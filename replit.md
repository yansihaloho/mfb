# FB Auto Helper Pro

A Facebook automation tool with a React frontend and Express API backend. Users log in with a Facebook access token and can run automation tasks like auto-like, auto-comment, auto-share, friend requests, group posts, and page likes.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/landing run dev` — run the frontend (port 18150)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — session signing secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- Frontend: React + Vite + Tailwind CSS v4 + wouter routing
- State: Zustand (persisted auth)
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/landing/` — React frontend (routes: `/`, `/dashboard`, `/bookmarklet`, `/multi`)
- `artifacts/api-server/` — Express API backend (routes: `/api/auth`, `/api/fb`, `/api/multi`)
- `artifacts/api-server/public/bookmarklet/script.js` — Bookmarklet script (112KB)
- `artifacts/api-server/src/lib/facebook.ts` — Facebook Graph API helpers
- `artifacts/api-server/src/lib/sessions.ts` — In-memory session store
- `artifacts/api-server/src/lib/task-manager.ts` — Task queue manager
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API contracts)

## Architecture decisions

- Auth is token-based: user provides FB access token → server validates → issues JWT session
- Tasks run server-side with progress/log streaming via polling (3s interval)
- Sessions are in-memory (no DB required for core functionality)
- Bookmarklet is served as a static file from the API server at `/api/bookmarklet`
- Multi-account feature manages separate session slots per token

## Product

- **Login**: Paste your Facebook access token to authenticate
- **Dashboard**: Run 6 automation tools (like, comment, share, friend add, group post, page like) with real-time progress
- **Bookmarklet**: JavaScript bookmarklet to extract FB token from browser
- **Multi-account**: Run automations across multiple FB accounts simultaneously

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- `DATABASE_URL` is required at startup even if no DB features are used (the `@workspace/db` lib throws on import)
- Bookmarklet script must be in `artifacts/api-server/public/bookmarklet/script.js`
- The landing app uses `zustand@^5.0.3` as a direct version dep (not in catalog) for persisted auth state

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
