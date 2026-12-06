# Operations guide

## What runs where
| Part | Where | Notes |
|---|---|---|
| Website and admin ("Studio") | Cloudflare Worker `ah-solutions` (OpenNext build of Next.js 15) | `apps/web/worker.ts` is the entry point: the site plus a daily clean-up job |
| Database | Firestore, project `ahsolutions085`, free Spark plan | see `docs/FIRESTORE.md` |
| Staff sign-in | Firebase Auth (email and password), roles in custom claims: `admin`, `editor`, `hr` | people are managed in Studio → Team access |
| Images | Cloudinary, folders `ah-solutions/site`, `/services`, `/projects`, `/general` | signed uploads straight from the browser |
| Bot check, alert email, analytics | Cloudflare Turnstile, Resend, Cloudflare Web Analytics | all optional; each switches on when its key is set |

## Settings (Cloudflare secrets, and `apps/web/.env` for local use)
Required: `FIREBASE_SERVICE_ACCOUNT` (the service-account JSON; locally `FIREBASE_SERVICE_ACCOUNT_FILE` is a path), `PUBLIC_ORIGIN` (the public address, no trailing slash), `APPLICATIONS_ENABLED=1`.
Images: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
Optional: `TURNSTILE_SECRET_KEY` (and `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, which is baked in at build time), `RESEND_API_KEY`, `STAFF_MAILBOX`, `MAIL_FROM`, `CF_ANALYTICS_TOKEN`.
`NEXT_PUBLIC_*` values are compiled into the build, so changing one needs a rebuild and deploy. Everything else takes effect on the next request after `wrangler secret bulk`.

## Deploy (needs Node 22)
```sh
export PATH="$HOME/.nvm/versions/node/v22.23.4/bin:$PATH"
pnpm cms:build && pnpm worker:build
cd apps/web && pnpm exec opennextjs-cloudflare deploy
```
Upload or change secrets with `pnpm exec wrangler secret bulk file.json` (delete the file afterwards).

## Before every release
`pnpm typecheck`, `pnpm test`, `pnpm claims:check`, `node scripts/boundaries.mjs`, then the browser suite against a production build (`pnpm --filter web start -p 3101`, `TEST_ORIGIN=http://127.0.0.1:3101 pnpm --filter e2e test`).
`pnpm test` includes a guard that every action the admin screens call exists in the staff API.

## Routine jobs
- **Daily 02:17 UTC** (cron in `wrangler.jsonc`): deletes applications and résumés older than 30 days, expired abuse counters and audit entries older than 180 days, then rebuilds the public snapshot. Failures appear in the Worker logs.
- **Logs:** Worker logging is on. Cloudflare dashboard → the Worker → Observability.

## People and access
Studio → Team access (administrators only). Roles: Administrator (everything), Editor (website content), HR (applications only: call tracking, notes, résumés, Excel). Removing a person takes effect on their next request; they are signed out. From a terminal, `node scripts/staff-access.mjs list|grant|revoke` does the same.

## Changing the public address
1. Add the domain to Cloudflare and attach it to the Worker (Workers → ah-solutions → Domains).
2. Set the secret `PUBLIC_ORIGIN` to the new address and redeploy.
3. Add the new hostname to the Turnstile widget.
4. In Resend, verify the domain and set `MAIL_FROM` to an address on it.

## If something looks wrong
- **Admin screen says a feature is "not connected" or fails:** check the browser's network tab for the `/api/staff` answer. "Unknown action" means a server/admin mismatch (the guard test should catch it).
- **Changes do not show on the public site:** public pages keep the published snapshot for 30 seconds; open Studio → save again to rebuild it.
- **Database limit reached (Spark plan):** the site keeps serving its last good copy and the designed defaults; the admin shows errors until the daily quota resets.
- **Set `FIRESTORE_LOG=1`** when running locally to print the billed reads and writes of every call.

## Changing what is released ("Coming soon")
Open `apps/web/cms/release.ts`. The list `comingSoon` holds Studio screens back: everyone who signs in, administrators included, sees a "Coming soon" page instead. Add a name to hold a screen (`['services', 'projects']`), delete it to open it. Names: editor, text, services, projects, jobs, settings, media, applications, inquiries, team. The Dashboard stays open, and this hides screens only: it does not change data or the public website. Your own computer shows everything (`NEXT_PUBLIC_SHOW_ALL_SECTIONS=1` in `apps/web/.env.development.local`). Then deploy as described above.

## New releases reach open tabs
Studio checks for a newer release when it opens, when you return to the tab and every five minutes. If one exists, a bar offers **Refresh now**, and Studio also refreshes by itself when you move to another screen (unless there are unsaved changes). The first deploy that includes this needs one manual hard refresh (Cmd + Shift + R).
