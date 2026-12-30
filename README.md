# Miroba Media

Standalone Cloudflare Workers edition of the version 7 website. Includes the interactive Customer Magnet, themes, WhatsApp, email, Calendly and inquiry forms. The original site is separate. GitHub edits do not sync to ChatGPT Sites.

## Launch on Cloudflare Workers

1. Create a fresh Cloudflare D1 database named `miroba-media-leads`. Copy its database UUID into `database_id` in `wrangler.jsonc`, replacing the placeholder. Keep the binding named `DB`. Commit that change. The UUID is an identifier. Never commit an API token.
2. In Workers & Pages, import this GitHub repository as a Worker. Choose branch `main`, repository root, Node 22.13 or newer, and worker name `miroba-media`.
3. Use build command `npm run build` and deploy command `npm run deploy`. Allow Cloudflare to install npm dependencies. The deployment script checks the D1 ID and applies pending SQL migrations before deploying. The build token needs Workers deployment and D1 write permissions. Keep preview branches disconnected from the production database.
4. Alternatively, on a computer with Node and npm, run `npm ci`, `npx wrangler login`, `npm run build` and `npm run deploy`. Verify your selected Cloudflare account first.
5. Test the workers.dev site, both themes, the game, contact and audit forms, WhatsApp, and Calendly. Verify a test entry in D1 with `SELECT kind, created FROM inquiries ORDER BY created DESC LIMIT 5;`. Review current free-tier limits before sending traffic. Connect your custom domain only after approval. Keep existing mail DNS records.

## Local checks

Run `npm ci`, `npm run db:local`, and `npm run dev`. Run `npm run check`, `npm run build`, then `npm run dry-run` to check the Worker bundle without publishing. The placeholder ID supports local checks only.

## Administration

- Edit public settings in app/config.ts, shared content in app/sections.tsx and styles in app/globals.css.
- The new D1 database starts empty. No existing inquiries or account credentials are included. Review leads through authorized D1 access.
- Email links open the visitor's email app. To enable notifications, configure LEAD_WEBHOOK and LEAD_SECRET as Worker secrets for a trusted HTTPS endpoint that accepts JSON and Bearer authentication. Test delivery separately.
- Do not commit local databases, .env files, .dev.vars, keys or tokens. Keep collection and retention practices consistent with the privacy page.
- The design directory contains Blender and Three.js sources. The runtime uses prebuilt files from public and vendor. Retain included third-party licenses.
## Staging workflow

The staging branch deploys to the separate miroba-media-staging Worker and miroba-media-staging-leads D1 database. Test updates on staging before promoting them to production.

When promoting changes to main, retain the production wrangler.jsonc settings. Do not merge the staging Worker name or D1 configuration into production.

Staging is publicly reachable; use test data only.
[Workers GitHub integration](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/) · [D1](https://developers.cloudflare.com/d1/) · [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
