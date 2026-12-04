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
- Single-admin dashboard: create, copy, filter, delete, and export links and visits.
- Public IP, approximate location, network/ASN, browser, device category, language, and referring hostname for likely browser requests.
- Preview-bot and prefetch classification; HEAD requests redirect without recording.
- Cloudflare-only metadata. No cookies, fingerprinting scripts, GPS requests, or third-party IP lookups.
- Thirty-day reporting window, with up to 2,000 recent requests shown.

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

Old records are removed when a tracked link is visited or the dashboard is loaded; deletion is **not scheduled**. Inactive deployments can retain older rows until the next cleanup. Deleting a link removes its visit records. Account-level backups/logs have their own retention policies.

## Security and responsible operation

Use this for links you manage and provide an appropriate privacy notice to your audience. The automatic redirect does not display a consent prompt. Do not use it to identify, harass, or secretly profile people. IP addresses and user agents are personal data in many contexts.

Admin/API access uses HTTP Basic authentication over HTTPS and a single shared secret. Mutating requests require the same origin. There is no built-in login throttling, multi-user access, or formal security audit. Consider Cloudflare rate limiting and access controls for your installation. The browser may cache Basic credentials; use a separate browser profile on shared machines.

## Development

```sh
npm test
npm run typecheck
npm run build
```

With the local preview running, `npm run test:smoke` checks authentication, redirects, bot handling, and deletion using a disposable local link.

Source: `worker/` handles edge authentication and routing; `app/` contains the dashboard and API; `lib/` holds classification and metadata helpers; `db/` and `drizzle/` define the database. `npm run db:generate` generates migrations after schema changes. Apply them locally before remote deployment. CI runs checks only and has no deployment credentials.

To rename the UI, edit `app/layout.tsx` and the branding in `app/dashboard.tsx`. Update the root destination in Wrangler, then rebuild before deployment. Never commit `.dev.vars`, `.wrangler`, database exports, visitor records, or credentials.

## License

MIT — see [LICENSE](LICENSE). Dependency licenses remain their own.
