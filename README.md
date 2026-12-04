# Domain Link Tracker

**Your domain. Your redirects. Your analytics.**

A self-hosted link tracker running on Cloudflare Workers and D1. Create branded links, redirect visitors automatically, and view request analytics in a private dashboard. No external IP lookup service or analytics subscription is required.

```text
links.example.com/             → your website
links.example.com/r/<id>       → saved destination + visit record
links.example.com/admin        → password-protected dashboard
```

## Screenshots

These screenshots show a local demo with **entirely fictional data**. Links use example domains; IP addresses come from reserved documentation ranges. No real visitor records or production account details are shown.

### Dashboard

Create branded links, review summary counts, and manage your link collection.

![Dashboard showing fictional campaigns, visit counts, and link creation](docs/screenshots/dashboard.png)

### Visit activity

An excerpt of the activity table, with device details expanded. Location and device labels are estimates; VPN status remains unknown.

![Visit activity with fictional IP addresses, approximate locations, networks, and device details](docs/screenshots/visit-activity.png)

## Features

- Immediate HTTP redirects with no intermediate page.
- Optional custom names such as `/r/spring-sale`, with duplicate-name protection.
- Edit link titles and destinations while preserving shared URLs and visit history.
- Download 1024px PNG QR codes generated locally in the browser.
- Single-admin dashboard: create, copy, filter, delete, and export links and visits.
- Public IP, approximate location, network/ASN, browser, device category, language, and referring hostname for likely browser requests.
- Preview-bot and prefetch classification; HEAD requests redirect without recording.
- Cloudflare-only metadata. No cookies, fingerprinting scripts, GPS requests, or third-party IP lookups.
- Thirty-day reporting window, with up to 2,000 recent requests shown.
- Daily scheduled cleanup of visits older than 30 days, even without dashboard traffic.

This is an early-stage project, built with React, TypeScript, Vinext (beta), Drizzle, Workers, and D1. It is intended for a single owner, not a public link-shortening service.

## Run locally

Use Node.js 22.13+ and npm. From this repository:

```sh
npm ci
```

Copy `.dev.vars.example` to `.dev.vars`, then set `ADMIN_PASSWORD` to a unique random value of at least 20 characters. Generate one with:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Set `vars.ROOT_REDIRECT_URL` in `wrangler.jsonc` to your HTTPS website. The all-zero database ID is a placeholder; local development does not use a remote database.

```sh
npm run db:migrate:local
npm run build
npm run preview
```

Open the local address printed by Wrangler followed by `/admin`. Username: `admin`; password: the value in `.dev.vars`. Local IP/geolocation data may be missing or synthetic. Local records are never copied to your deployed database automatically.

## Deploy to your own Cloudflare account

1. Create a Cloudflare account and authenticate:

   ```sh
   npx wrangler login
   npx wrangler d1 create domain-link-tracker
   ```

2. In `wrangler.jsonc`, set a unique Worker `name`, your new D1 `database_name` and `database_id`, and `vars.ROOT_REDIRECT_URL`. Keep the binding named `DB`. Use a new database for each independent installation.

3. Apply migrations and deploy:

   ```sh
   npm run db:migrate:remote
   npm run build
   npm run deploy
   npx wrangler secret put ADMIN_PASSWORD
   ```

   Enter your random password at the secret prompt. Until this is configured, admin access fails closed with HTTP 503. The password belongs in a Worker secret, never in `wrangler.jsonc` or GitHub. `.dev.vars` is local only.

4. Open the printed `workers.dev` URL at `/admin`. Create a link to an external HTTPS page and test it. Ordinary visitors never need a Cloudflare account.

### Add a custom domain

Your domain must be an active zone in the same Cloudflare account. Use a spare subdomain, such as `links.example.com`. Preserve existing website and mail DNS records when moving an existing zone to Cloudflare.

Add this top-level property to `wrangler.jsonc`, replacing the example hostname:

```json
"routes": [
  { "pattern": "links.example.com", "custom_domain": true }
]
```

Then rebuild and deploy. Cloudflare provisions the Custom Domain and certificate; resolve any conflicting record for that exact hostname before attaching it. Your main website can remain on its current host. Create/copy links from the custom-domain dashboard so shared links use that hostname.

Official references: [Worker Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/), [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/), [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/). Workers and D1 have usage limits; check [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) and [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) before choosing a plan. This project does not guarantee unlimited free hosting.

## What the numbers mean

These are **requests, not verified people or unique clicks**. Social apps can fetch links to build previews. Recognizable bots are separated, but browser-like bots can still pass the heuristic and real browsers can be unclassified. Repeated visits are recorded separately.

IP geolocation describes an estimated network location, not a person's home or GPS coordinates. VPN exits and stale databases can produce the wrong city or state. VPN status is **unknown**; a hosting provider's name does not prove VPN use. Device labels such as “iPhone” come from browser identification and do not reveal an exact hardware model.

Likely browser requests store IP, country, Cloudflare location/network metadata, user agent, language, referring hostname, time, and link ID. Automated/unclassified requests store time, link ID, classification, and user agent, but not IP or enrichment fields. Referrer paths and query strings are discarded. Root-page redirects are not recorded.

Old visit records are removed daily at **03:00 UTC** by a Cloudflare Cron Trigger, with additional cleanup on tracked visits and dashboard loads. The daily schedule can leave expired records stored until the next successful run; monitor scheduled-event failures in Cloudflare. Cleanup preserves the links themselves. Deleting a link removes its visit records. Account-level backups/logs have their own retention policies.

## Custom names, editing, and QR codes

When creating a link, optionally enter a custom name such as `spring-sale`. Names use 3–64 lowercase letters, numbers, or hyphens, and must start and end with a letter or number. Uppercase input is normalized. Leave the field empty to generate a random ID. Names are unique across all links, including existing random IDs; duplicates return a conflict instead of replacing a link.

Use **Edit** beside a link to change its title or HTTPS destination. Its shared `/r/…` URL and past visit records stay the same. Custom names cannot be renamed after creation, so existing shared links and printed QR codes remain usable. Historical visits remain associated with the link; previous destinations are not versioned.

Use **QR code** to preview and download a PNG. The image encodes the shared tracking URL, not the current destination, so later destination edits also work for printed codes. Generation happens entirely in your browser with no external QR service. Open the admin dashboard on the hostname you want to share before downloading, and scan a code before printing it.

## Updating an existing installation

Keep your own Worker name, database ID, custom domain, and root destination when pulling updates. Do not replace these with the example config. The new migration adds a time index for scheduled cleanup; it does not rename existing links or remove their history.

Add the following top-level setting to your Wrangler configuration if it is missing:

```json
"triggers": { "crons": ["0 3 * * *"] }
```

Then run:

```sh
npm ci
npm run db:migrate:remote
npm run build
npm run deploy
```

Confirm the daily cron appears under your Worker's triggers in Cloudflare. Schedule changes can take time to propagate; see [Cloudflare Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/). The repository's CI never deploys or touches your remote database.

## Security and responsible operation

Use this for links you manage and provide an appropriate privacy notice to your audience. The automatic redirect does not display a consent prompt. Do not use it to identify, harass, or secretly profile people. IP addresses and user agents are personal data in many contexts.

Admin/API access uses HTTP Basic authentication over HTTPS and a single shared secret. Mutating requests require the same origin. There is no built-in login throttling, multi-user access, or formal security audit. Consider Cloudflare rate limiting and access controls for your installation. The browser may cache Basic credentials; use a separate browser profile on shared machines.

## Development

```sh
npm test
npm run typecheck
npm run build
npm run test:scheduled
```

With the local preview running, `npm run test:smoke` checks authentication, redirects, custom names, editing, bot handling, and deletion using disposable local links. `npm run test:scheduled` tests the compiled Worker's scheduled handler and concurrent duplicate-name protection with a fresh isolated database. It does not use local or remote visitor records.

Source: `worker/` handles edge authentication and routing; `app/` contains the dashboard and API; `lib/` holds classification and metadata helpers; `db/` and `drizzle/` define the database. `npm run db:generate` generates migrations after schema changes. Apply them locally before remote deployment. CI runs checks only and has no deployment credentials.

To rename the UI, edit `app/layout.tsx` and the branding in `app/dashboard.tsx`. Update the root destination in Wrangler, then rebuild before deployment. Never commit `.dev.vars`, `.wrangler`, database exports, visitor records, or credentials.

## License

MIT — see [LICENSE](LICENSE). Dependency licenses remain their own.
