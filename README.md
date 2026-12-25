# AI on the House • Design review 01

The supplied GitHub repository had no branches, commits, files or deployment configuration when cloned. Work stays on the local design/scout-preview branch until review. No production services are connected.

## Try the preview

Use Node 22.12+ and run `npm ci`, then `npm run dev`. Open the local address Vite prints. For the browser checks, run `npm run build`, serve dist on port 3000 and run `npm test` with Chromium installed at /usr/bin/chromium.

- Search for “Python” or “free AI courses with certificates for beginners”. Filter by provider. Open a title to see evidence. Click an official link to enrol externally.
- Select up to four courses. Compare requirements side by side. Save courses and change progress under My learning. Refresh to check persistence.
- Use Owner demo in the footer. Hide a listing or edit the design. Preview a draft, apply locally and restore the previous design. A hidden course can still be opened from an existing saved list or direct link. No access control is implied.
- Data stays in localStorage under scoutV1. Use sample data only. Clearing site data resets this demo. The certificate view includes only records with an evidenced free credential. Week counts refer to syllabus units, not workload. Level is editorial. The search uses keywords and a small number of intent rules. It cannot infer arbitrary phrases.

## Design decision log • 24 December 2026

1. The reference portfolio lets a character follow the pointer. Scout uses independent CSS head, arm and eye movements over an original clay Earth illustration. This avoids WebGL startup cost. Earth gently turns in the picture plane. True spherical rotation and touch-specific reactions remain open for review.
2. Paper Cream #FFF8E7 and Midnight Ink #29283B anchor the dot grid. Lilac #DCD2F5 signals primary actions, Peach #F7CDBB highlights text, Sage #C8DEC7 marks free credentials. Blue #C9E1F5 and Butter #F6E5A3 group cards. Warm Ivory #F5EFE6 is reserved for secondary surfaces. Kalam headlines, Patrick Hand body and Caveat notes are served locally. The mobile layout stacks search before illustration. Reduced motion follows the device setting.
3. A static Vite build keeps design review independent of accounts and paid services. The catalogue is synchronous. Animated results appear immediately, without simulating a network crawl. No live provider checks, remote analytics or enrolment claims.
4. Approval remains pending. Record requested changes here, update the affected specification, test the revised preview and seek explicit approval before production work or deployment.

## Proposed application after approval

Move the preview into Next.js App Router with React, TypeScript, CSS tokens and accessible server-rendered course pages. Keep Scout lightweight. Add Motion or a 3D renderer only if user testing warrants the download. Prefer Vercel with Netlify as a fallback. Keep migrations and scheduled workers independent of the hosting provider. Use separate development, staging and production credentials.

Public navigation covers Home, Explore, Free Certificates, Roadmaps, Compare and My Learning. Add newly discovered and expiring views, provider pages, about, feedback, submission, privacy and terms. Use canonical links, metadata, a sitemap and structured data only for evidenced facts. The personal area adds goals, notes, history, certificate storage and export/deletion. The private owner area adds moderation, sources, jobs, revisions and audit history. Publish settings by promoting validated drafts in one transaction. Retain previous asset versions for rollback.

### PostgreSQL and security

- providers and provider_sources hold domains, method, permission evidence, request budget and check cadence. courses reference providers with unique provider/external ID and canonical URL constraints. Store title, original summary, official and enrolment URLs, syllabus, duration units, prerequisites, format, languages and lifecycle dates. Join skills, categories and roadmap steps by ID.
- offers store fees, currencies, access conditions, region, deadline and availability. credentials distinguish completion certificates, badges, attendance, professional certification and accreditation. Keep assessment, eligibility, evidence URL, timestamp and reviewer per verification. Distinguish free learning with paid credentials, no certificate, conditional, limited-time, trial, fully free and unknown. Default to confirmed current free access. Never infer free credentials from free content.
- Use PostgreSQL full-text indexes, aliases and structured filters before considering optional semantic ranking. Do not treat unknown duration as zero. Index expiry and last check separately.
- Supabase Auth and row-level security restrict saved_courses, progress, notes and certificate_files by user ID. Private storage uses short-lived signed URLs, file validation, scanning and quotas. Public reads see published records only. Check owner roles server-side with MFA, log mutations and keep service keys off clients. Sanitize content, validate outbound hosts, throttle submissions and validate palette contrast before publishing.
- Keep submissions, design_revisions, job_runs, source_errors and audit_events separate. Back up and test recovery before launch.

### Source review and automation

Reviewed public pages on 24 December 2026. Evidence links accompany each record in data.js. [CS50 AI](https://cs50.harvard.edu/ai/certificate/), [Python](https://cs50.harvard.edu/python/certificate/), [SQL](https://cs50.harvard.edu/sql/certificate/) and [R](https://cs50.harvard.edu/r/certificate/) specify a free CS50 certificate subject to assessment. The paid edX verified option is separate. [Hugging Face](https://huggingface.co/learn/agents-course/unit0/introduction) describes free access and certification. Course completion and credential issuance were not tested.

Keep CS50 manual pending permission. Its robots endpoint returned 404. [Hugging Face robots](https://huggingface.co/robots.txt) permits crawling but does not establish reuse rights. Evaluate the [GitHub Contents API](https://docs.github.com/en/rest/repos/contents) for licensed course repositories, respecting API limits and each repository licence. Prefer authorised catalogues, feeds, partner APIs and manual submissions. Review terms per source before enabling any adapter. No gated pages or copied lessons.

Run an idempotent daily GitHub Actions job with a manual owner trigger and a concurrency lock. Fetch only enabled sources with timeouts, conditional requests and bounded retries. Normalise URLs, deduplicate by external ID then canonical URL, and queue fuzzy matches for review. Compare evidence against prior versions. Quarantine changed prices, missing credentials, expired offers and stale claims. On request failure preserve prior evidence, mark freshness and alert the owner. Publish only validated changes. Record counts, errors and next run. Test these cases with fixtures before activation.

### Monthly budget in USD

The static preview uses no paid APIs. A qualifying small noncommercial pilot could start at $0 within hosting, database and job allowances. [Vercel Pro](https://vercel.com/pricing) starts around $20 for one seat and [Supabase Pro](https://supabase.com/pricing) around $25 for one small project, roughly $45 combined before tax, domain, mail, extra compute, storage, bandwidth, backups and job overages. Check eligibility and [Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) at launch. Set spending alerts and cap job size. Use no paid AI by default.

### Release gate

Before launch, test permissions across users, failed imports, duplicate merges, repricing, missing evidence, expiry, file isolation, keyboard and screen reader access, mobile browsers, backups and rollback. Prepare migrations, maintenance instructions, environment template, test report and deployment documentation only after design approval. Deployment and production pushes require separate explicit permission.

## Design review 02 • Scout and Earth

Supersedes the clay globe in decision 1. A floating white robot with teal trim, orange details and cyan LED eyes stays centred on a spherical Earth. Desktop uses a cropped 76vw globe with search at left. At 850px and below the full globe spans 78vw above the controls. No satellite. Canvas projects [surface and cloud maps from Three.js examples](https://github.com/mrdoob/three.js/tree/dev/examples/textures/planets) with separate rotation speeds. Confirm texture redistribution terms before public deployment. Reduced motion keeps the globe stationary. The star field and articulated SVG mascot are local assets. Approval pending.

## Design review 03 • Search first on mobile

Up to 850px, show the search field, Earth with Scout, then the two course links. Keep the desktop composition. Scout cycles through short written tips every 5.5 seconds and reacts to search text, focus and course link hover. Tips use local rules and never send search text to an external service. Reduced motion stops automatic cycling and pointer tracking.

## Hosting the current preview on Netlify or Vercel

The repository root contains a standalone Vite app. Use Node 22.12 or later in the 22.x series. Run `npm ci` followed by `npm run build`. The complete static site is in `dist/`. Hash routes such as /#explore require no server rewrites. No API keys or Sites credentials are needed.

- Netlify — Import the GitHub repository, select the intended branch and leave the base directory at the repository root. netlify.toml supplies the build command and publish directory.
- Vercel — Import the GitHub repository, use the root directory and Node 22.x. vercel.json selects Vite and sets the install command, build command and output directory.
- Review the deployment audience before publishing. For a private review, configure access protection before linking a branch. For production, choose an approved release branch. The current design/scout-preview branch contains a demonstration.
- These deployments are independent of ChatGPT Sites. Hosting changes do not transfer browser-local progress or activate course discovery. Editing data.js and rebuilding updates this static catalogue. There is no daily refresh.

## Design review 04 • Functional parity

Both targets remain in design review. Use one source tree and build for Sites and for a future Netlify or Vercel deployment. Run `npm run build` then `node parity.mjs /path/to/sites/dist` with the exported Sites static directory. This runs the same Chromium checks on separate local origins and checks the hosting configuration. It does not validate provider accounts, live routing or production services.

Production acceptance requires search, comparison, roadmaps, authenticated personal dashboards, progress, private certificate storage, protected owner editing, verified daily discovery and data export/deletion on both hosts. Use a common hosted backend and one scheduled ingestion job, with both frontend origins allowed. Verify a saved course and an owner change across hosts and check cross-user access denial before release. Browser storage is currently isolated per origin. Production implementation and public launch remain subject to separate approvals.

## Design review 05 • AI support skills

The catalogue now includes four Microsoft Generative AI for Beginners lessons, a Learn Prompting guide and an OpenAI Academy resource. Follow the prompt writing roadmap from model basics to responsible use. Official links live in data.js. Free reading does not establish free credentials or free API use. The original five records remain the only entries in the free certificate view.

## Design review 06 • automated discovery

Use [the discovery guide](discovery/README.md) for this branch. It supersedes the static catalogue setup above. The review includes a database-backed catalogue, a separate reading collection and a private Discovery desk. The production schedule is disabled. No changes to the default branch or hosted Sites release are implied.

## Design review 07 • Owner simulation and Discovery Lab

The mobile reference supplies the fictional examples and 7:15 AM time in the owner simulation. Run now, pause/resume, reset, status filters and review decisions affect only in-memory demo data. The real review desk remains key-protected under #discovery. The proposed 6 AM IST production schedule is unchanged and disabled. The development tools below the simulation retain the browser-local visual editor and visibility controls.

Search by typing in the hero or combining the landing Discovery Lab filters. The suggestions are keyboard accessible. Hover to know more expands the course summary on pointer entry. On a touchscreen tap the label or non-interactive card area to expand and tap again to close. Links, saving and comparison have their own actions. Run node search-check.mjs with the local review server for touch and desktop checks.

### Discovery Lab design review

Open `/#lab` for the responsive neon circuit. Topic, level and certificate filter the existing catalogue locally. The AI chip visualizes the filter flow. Pause lights or use reduced motion to stop the pulses. Run `node lab-check.mjs` with the preview running to check the interaction.
