# A&H Solutions

The public site runs on Next.js and builds for Cloudflare Workers with OpenNext. Firebase Functions handle publishing, staff authorization and submissions. With online intake disabled, the Contact page opens a proposal draft in your email app. The Careers page links to email applications for the listed Srinagar roles.

## Run locally

Use Node 22.23 or later in the 22.x line and pnpm 10.28.0.

```sh
pnpm install --frozen-lockfile
cp -n apps/web/.env.example apps/web/.env
pnpm dev
```

Open http://localhost:3000. Use /quote for a team proposal, /careers for openings and /admin for staff access. The public pages work without a Firebase account. Published jobs and editorial content require FIREBASE_CATALOG_URL.

## Verify

```sh
pnpm test
pnpm claims:check
pnpm typecheck
pnpm worker:build
pnpm --filter web exec wrangler dev --local
```

See docs/OPERATIONS.md for emulator and provider configuration and docs/IMPLEMENTATION-STATUS.md for verification scope.
