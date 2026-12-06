# A&H Solutions

The public site is a set of designed pages (`apps/web/site-src/*.html`) served by Next.js and built for Cloudflare Workers with OpenNext. Data lives in Firestore on the free Spark plan; the site talks to it from its own server routes (`/api/staff`, `cms/siteData.ts`), so no Cloud Functions are needed. The old `functions/` folder was removed (it is still in git history if a paid plan ever needs it). The default local configuration displays the public site with intake closed.

## How the pieces fit

- **Designed pages.** `apps/web/site-src` holds the seven pages. `pnpm cms:build` turns every visible text into an editable slot and writes `apps/web/cms/generated/` (commit these files; CI checks they are current). With no edits the served HTML is byte-identical to the source.
- **A&H Studio, the admin platform at `/admin`.** Staff sign in with a Firebase account that has the `admin` or `editor` claim. It has: a **Website editor** that shows the real pages in a preview where you click any text to edit it and hover any photo to replace it; **Page text** (every sentence and photo in a list); **Services** and **Projects** (add, edit, reorder, delete, with photos); **Careers** (publish and delete jobs); **Contact & settings** (phones, emails, address, social links applied across every page); a **Media library** backed by Cloudinary; and an inbox for applications and inquiries. Editors can change content; administrators also manage settings, delete images and read the inbox.
- **How content reaches the site.** Text and photo edits are saved to Firestore (`site/text`), company details to `site/settings`, services and projects to their own collections, and the pages read them with a 30-second cache. Until the first change to services or projects, the built-in content in `cms/catalog-defaults.json` is shown, and the first change copies it into Firestore so nothing is lost. If the database is unreachable the site falls back to the built-in content.
- **Photos.** Photos are stored and delivered by Cloudinary (set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`). The browser uploads straight to Cloudinary with a signature from the server, so the secret never reaches the page. Without those variables everything else works and photo controls explain what is missing.
- **Jobs.** Published roles appear on `/careers` and get their own page at `/careers/<slug>` with an application form (set `APPLICATIONS_ENABLED=1`). If the service account is not configured, the designed sample roles stay in place.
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

Open http://localhost:3000 and http://localhost:3000/admin. For automated checks of the admin in development only, `ADMIN_DEV_TOKEN` (server) with `NEXT_PUBLIC_ADMIN_DEV=1` and `NEXT_PUBLIC_ADMIN_DEV_TOKEN` (browser) bypass sign-in; the server ignores the token in production builds, so keep these out of `.env` files you deploy.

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

See docs/OPERATIONS.md for deployment, settings and routine jobs, docs/FIRESTORE.md for the database, and docs/IMPLEMENTATION-STATUS.md for verification scope.
