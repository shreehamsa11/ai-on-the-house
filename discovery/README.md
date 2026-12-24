# Scout discovery • owner review

This branch is an isolated development build. It does not change the private Sites release, the GitHub default branch or a production schedule. Source of truth here is SQLite on the review server. The read-only fallback in discovery/public.json is a point-in-time export for static hosting. A static build on its own cannot run jobs.

## Run and inspect

Use Linux, Python 3.12+, Chromium and Node 22.12+. From the repository root run these commands in order.

```sh
npm ci
python3 discovery/engine.py
python3 discovery/export.py ../review
npm run build
python3 discovery/service.py
```

The service listens on port 3000 by default. Keep it behind an authenticated private HTTPS gateway. Open /#fresh, /#providers, /#explore and /#discovery. The local process generates a random preview key in .runtime/owner-key.txt on first start. Use it only on the private discovery screen. It stays in page memory until you lock, reload or navigate away. Keep the file private. To rotate, stop the service, move the key file outside the checkout and restart. Never commit the key or send it in a URL. The original visual editor under /#owner still changes browser-local settings only. It cannot change discovery data.

1. Unlock Discovery desk. Expand the run, course decisions and verification records to review outcomes and source links. An empty proof means the parser found no conclusive phrase. The export includes the last 60 reports and 100 change records. Counts describe the scanner's database, not unique new offerings worldwide. The first import included five existing site entries.
2. Run discovery checks both enabled providers. Refresh source limits the scan to one provider. Recheck without cache requests all pages again. Retry failures appears after an integration error. Concurrent runs are locked. The server permits one manual scan start per minute. Refresh the page if you leave before a job completes.
3. Disable a source to stop new fetches. Prior verified listings remain until archived or stale. Archive and Restore apply only to A/B/C listings. Unsupported URLs stay as disabled candidates. Enter the same candidate name and a new HTTPS path to update it. To promote a provider, confirm terms, implement a constrained adapter with a host allowlist, add evidence tests and review it before enabling. Never point the scanner directly at arbitrary submissions.
4. Check the free certificate view and search for diffusion. The catalogue reads /api/catalogue and polls selected public routes every 30 seconds. Archived records are excluded. Saved progress stays on the original browser. Reading resources remain separate from verified credentials.
5. To back up, use discovery/export.py as above. This creates a consistent SQLite backup, coverage CSV, record CSV and reports JSON, and refreshes the bundled public snapshot. Restore by stopping the server, retaining the old .runtime directory as a rollback copy, then putting scout.sqlite in a private new .runtime directory as scout.db and restarting. Review the restored run history before enabling sources. Snapshot rebuilds are needed for offline copies only.

## Evidence and failure policy

The supplied list contains 218 named entries and five GitHub directories. The registry contains all 223. The European Digital Skills portal appears twice. Only Harvard CS50 and Hugging Face Learn have working adapters. Candidate URLs are research leads, not verified endpoints. All five repository records include activity and available licensing metadata. A missing licence or NOASSERTION is not permission. No third-party directory automatically establishes pricing. The separate 220-item directory mentioned in the prompt was unavailable for reconciliation.

The adapters read the CS50x course menu and the Hugging Face Learn index. Only selected AI-supporting CS50 routes and Learn course links are in scope. They request public HTML and follow restricted same-host redirects. A course needs a title, an official URL and explicit learning and credential signals. See engine.py for supported text patterns. Only A (free certificate), B (paid certificate) and C (explicitly no certificate) enter the default catalogue. D/E (conditional or temporary), F/G (partial or trial), H (unknown or conflicting) stay outside it. I (removed or no longer free) is archived. Neither enrolment nor award issuance was tested. Paid edX upgrades are separate from free CS50 certificates.

Use the provider links to review ambiguous results. Rules are English and provider-specific. They may miss changed wording, hidden eligibility, account-only fees or new deadlines. No universal price extraction is claimed. No D/E offer has a verified live deadline here. The expiry sweep handles stored ISO deadlines. Canonical IDs and URLs prevent exact duplicates. Cross-provider fuzzy merges still require implementation. Permanent 404/410 moves known links to review. A temporary failure preserves records and prior success time. Database reads suppress records older than seven days. The static snapshot is historical. Reports include interrupted jobs, provider errors, previous and current metadata, and first-seen times. Repeated fetches use validators when available. Sunday scheduler checks bypass validators.

## Production proposal • awaiting approval

Use one persistent PostgreSQL database (Supabase), row-level access policies, authenticated owner roles with MFA and a private server-side worker. Retain ordinary browser catalogue access through a read-only API. Deploy the same frontend to Sites and the selected portable host. Migrate SQLite records and history preserving course IDs. User state, owner approval workflows and certificate storage require separate access-controlled migration. The Python development server and key are unsuitable for public production.

The target is 06:00 Asia/Kolkata, 00:30 UTC. scheduler.py implements the due-time gate with a last-success date. It is off by default. No scheduler is installed. The sample cron file is documentation only. Run a single worker with persistent storage and a job lock. Do not use an ephemeral runner for SQLite. For cloud operation, use a managed scheduler with a shared database lock, idempotency, a watchdog and alerts for a missing success by 07:00 IST. Delayed starts are possible. Use a separate weekly job for provider vetting. A missed-run watchdog, email, production schedule editor and alert destinations are pending. Manual retry and run history work in this preview.

Optional Brave Search uses BRAVE_SEARCH_API_KEY from the server environment, rotating the 31 queries in queries.txt with month/year and a recent-results filter. It stores leads only. No key was configured or API calls made. Search provider quotas and fees vary. No paid AI model is required. Review terms, robots rules and access budgets again before expanding. Public HTML access alone does not prove redistribution rights.

Current preview uses no new paid services. A small pilot might fit free tiers. A planning estimate for one Vercel Pro seat and one Supabase Pro project is about USD 45/month plus worker, search, mail, storage and usage. Check current eligibility and prices before purchase. Sites and Netlify have separate plan limits.

## Verification

Run python3 discovery/test_engine.py for isolated fixtures. Run python3 discovery/replay_test.py after a complete live scan of the two review providers. This replays the cached evidence in a temporary empty database at a controlled 06:00 IST, including a second tick. It never turns on the real scheduler. Run npm test against the review build and node discovery-check.mjs for the key gate and public discovery result. Adding --run performs a live manual deep scan. Counts in the review tests reflect this dataset and must be revisited if providers change.

The operator still needs production-level source approval, course editing, merging, reviewer roles, additional metadata and category filters, a shared API, hosted scheduling and monitoring, and cross-host tests. Verify price changes, backups, account isolation, mobile screens and real cloud job execution before launch.
