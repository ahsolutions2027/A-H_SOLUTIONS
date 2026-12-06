# Verification status

**Verified on the live deployment (Cloudflare Workers, real Firebase, Cloudinary, Turnstile, Resend), with test data removed afterwards:**
- Public pages, detail pages, 404 and sitemap; security headers; admin and API access control for administrator, editor and HR roles.
- Visual editor: text and photo edits publish to the live page and reset cleanly. Company settings, services, projects and jobs: save, appear on the public site, delete.
- Applications: public form with bot check, PDF validation, rate limit, résumé storage and download, alert email, call tracking, filters, Excel download, deletion, and the 30-day automatic clean-up (tested with a planted 40-day-old record).
- Cloudinary: signed uploads into the folder structure, listing, delivery and deletion.
- Team access: invite, change role, remove (a removed person's existing sign-in is refused at once). Forgot-password.
- Database cost: public page refresh costs 1 read; measured per action in docs/FIRESTORE.md.
- Browser suite: every page at 320 to 1920 px, menu, sideways scroll, accessibility.

**Not verified:** Lighthouse scores; the daily scheduled run on Cloudflare (the same code was run locally with a test trigger); the Excel file in Microsoft Excel beyond one download check; behaviour on a custom domain (not attached yet).

**Known limits:** inline editing covers text and photos on the seven main pages; services, projects and jobs are edited as records. Résumés are stored in Firestore (PDF, up to 600 KB) because file storage needs a paid plan. Applications are deleted after 30 days by design. There is no automatic backup of the database.
