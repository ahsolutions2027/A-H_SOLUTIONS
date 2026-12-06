# Firestore data model, access and cost

The database is Firestore on the free Spark plan (50,000 reads, 20,000 writes and 20,000 deletes a day, 1 GiB stored).
The browser never touches it: every read and write goes through the website's own server (`apps/web/server/firestore.ts`)
using a service account, and `firestore.rules` refuses everything else.

## Collections

| Path | What it holds | Written by | Lifetime |
|---|---|---|---|
| `site/published` | One snapshot of everything the public site shows (text edits, settings, open roles, services, projects) | rebuilt on every admin save and once a day | permanent, rebuilt |
| `site/text` · `site/settings` · `site/catalog` | Source data for the snapshot: text overrides, company details, "services/projects saved" flags | admin panel | permanent |
| `roles/{slug}` | Job postings | admin panel | until deleted |
| `services/{slug}` · `projects/{slug}` | Catalog entries, created on the first save | admin panel | until deleted |
| `applications/{id}` | One candidate application, call status, HR note | public form, HR | **30 days** |
| `applicationFiles/{id}` | The résumé (base64 PDF, max 600 KB), same id as its application | public form | **30 days** (deleted with the application) |
| `rate/{hash}` | Applications per connection per hour (abuse limit) | public form | about 2 hours |
| `audit/{id}` | Who changed what (content, settings, team, deletes) | admin panel | **180 days** |
| `staffAccess/{uid}` | When a person's role last changed, so old sign-ins stop working at once | admin panel | permanent (one tiny doc per person) |

Indexes: none needed. Every query filters or sorts on a single field, which Firestore indexes automatically.

## Reads and writes (what each action costs)

| Action | Reads | Writes |
|---|---|---|
| Public page, any page, any number of visitors | **1 per server instance per 30 s** (the snapshot) | 0 |
| Admin saves content (text, role, settings, service, project) | about 10 (rebuilds the snapshot) | 2 to 3 |
| Candidate applies | 2 | 3 |
| HR marks a call status | 0 | 1 |
| HR opens the applications list | one per application (30 days of them) | 0 |
| Sidebar badge | 1, at most once a minute | 0 |
| Dashboard | about 8, kept for a minute | 0 |
| Résumé download | 1 | 0 |
| Daily clean-up (02:17 UTC) | about 15 | one delete per expired record |

Set `FIRESTORE_LOG=1` when running the server to print the billed reads and writes of every call.

## Clean-up

A Cloudflare cron trigger (`wrangler.jsonc`) runs `server/retention.ts` daily: it deletes applications and résumés older than 30 days,
expired abuse counters and audit entries older than 180 days, then rebuilds the snapshot. Opening the applications list runs the same
clean-up at most once an hour as a backstop.
