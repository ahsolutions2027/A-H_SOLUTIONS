# A&H Solutions

The public site is a set of designed pages (`apps/web/site-src/*.html`) served by Next.js and built for Cloudflare Workers with OpenNext. Data lives in Firestore on the free Spark plan; the site talks to it from its own server routes (`/api/staff`, `cms/siteData.ts`), so no Cloud Functions are needed. The old `functions/` folder is kept for a future paid-plan intake pipeline and is not used. The default local configuration displays the public site with intake closed.

## How the pieces fit

- **Designed pages.** `apps/web/site-src` holds the seven pages. `pnpm cms:build` turns every visible text into an editable slot and writes `apps/web/cms/generated/` (commit these files; CI checks they are current). With no edits the served HTML is byte-identical to the source.
- **Admin panel at `/admin`.** Staff sign in with a Firebase account that has the `admin` or `editor` claim. Editors can change website text and job postings. Administrators also see the inquiry and application inbox.
- **Editing text.** The admin panel's *Website text* view saves overrides to Firestore (`site/text`) through `/api/staff`. Pages read them with a 30-second cache and fall back to the designed wording if the database is unreachable.
- **Jobs.** Published roles appear on `/careers` and get their own page at `/careers/<slug>`. If the service account is not configured, the designed sample roles stay in place.
- **Motion.** `apps/web/public/fx` holds the animation layer (GSAP, ScrollTrigger, SplitText, Lenis, a hero network canvas). It is optional: pages are complete without it and it stands down for reduced-motion users.

## Firebase setup (free Spark plan)

1. Enable **Authentication → Email/Password** and add staff users.
2. Create the Firestore database in production mode (rules deny all direct access; the server uses a service account).
3. Generate a service-account key (Project settings → Service accounts). Locally set `FIREBASE_SERVICE_ACCOUNT_FILE` in `apps/web/.env`; on Cloudflare store the JSON as the `FIREBASE_SERVICE_ACCOUNT` secret (`wrangler secret put FIREBASE_SERVICE_ACCOUNT`). Never commit the key.
4. Give a user a role: `node scripts/staff-access.mjs grant someone@example.com admin` (or `editor`). Use `list` to see users. They sign out and in again afterwards.

## Run locally

Use Node 22.23 or later in the 22.x line and pnpm 10.28.0.

```sh
pnpm install --frozen-lockfile
cp -n apps/web/.env.example apps/web/.env
pnpm dev
```

Open http://localhost:3000. The public pages work without a Firebase account. To look at the staff dashboard without Firebase, set `NEXT_PUBLIC_ADMIN_DEMO=1` in `apps/web/.env` and open /admin (demo data stays in the browser; never enable it in production).

## Verify

```sh
pnpm test
pnpm claims:check
pnpm typecheck
pnpm build
pnpm worker:build
pnpm --filter web exec wrangler dev --local
```

End-to-end checks (every page at 320 to 1920 px, menu, sideways scroll, accessibility) run against a running build:

```sh
pnpm --filter web start -p 3101 &
TEST_ORIGIN=http://127.0.0.1:3101 pnpm --filter e2e test
```

See docs/OPERATIONS.md for emulator and provider configuration and docs/IMPLEMENTATION-STATUS.md for verification scope.
