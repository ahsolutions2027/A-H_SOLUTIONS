# Operating decisions
|Decision|Reason|How to reverse|
|---|---|---|
|One Next application, domain logic in pure modules|One operating team; independent frontend/backend deployments cost more coordination|Extract only a module with an independent scaling or ownership requirement|
|Use a pnpm workspace and Turbo|Shared types, tokens and one atomic change across packages|Split after agreeing versioned contracts|
|Postgres transactional outbox for production|A notification failure must never discard a lead|Change delivery adapters, preserving submission identity|
|Use SQLite for local inquiry acceptance|Allows durable, transactional offline verification|Replace the local adapter before production; production fails closed|
|Payload as intended editorial source|Structured revisions and publishing workflow|Keep editorial queries behind a repository boundary|
|Private quarantine for uploads|Unscanned files cannot enter staff workflows|Replace scanner behind the media boundary|
|Production excludes unapproved claims|Expiry and consent travel with evidence|Approve each record individually|
|No testimony or sample vacancies seeded|Visitors may rely on apparent endorsements or offers|Publish only approved, current records|
|Navy structure, gold actions, dark coral emphasis|Preserves Stitch hierarchy on light surfaces|Change semantic tokens and repeat contrast tests|
|Source Serif and humanist sans direction; local Georgia and Trebuchet fallbacks|Avoid remote fonts or shipping unlicensed assets|Install licensed self-hosted cuts after specimen review|
|Handover slip replaces background grid|Connects the capsule form to staffing work|Change hero artwork without changing navigation|
|Keep media frames for future photography|No cleared floor photographs supplied|Insert consented media only|
|Use a desk index and selected record|Four services remain directly addressable on mobile|Replace presentation without changing service URLs|
|Four desks; telecom within telecalling, project management in operating models|Matches the new brief|Change desk taxonomy centrally|
|Estimator uses explicit arithmetic, no performance projection|Capacity depends on the brief|Replace assumptions with dated approved evidence|
|Keep “Great service is practised, not promised.”|Approved headline|Alternatives: Good work begins with a clear brief. / Every shift starts with a standard. / Trust is earned one handover at a time.|
|Prefer static posters and native interaction until assets arrive|Keep both entry paths available on slow devices|Enable cinematic layer only after asset and accessibility review|
