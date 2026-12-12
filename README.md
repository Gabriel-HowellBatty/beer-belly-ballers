# Beer Belly Ballers FC

## Preview (no installation)
Open `public/index.html` in a browser. It uses clearly labelled example data and local browser storage. The preview admin password is `BALLERS`. This is not the live admin password. Alternatively add `?preview=1` to the local dev URL to see example data. Preview changes do not sync.

## Local live-mode development
1. Install Node.js (LTS) if needed. Open this folder in VS Code. Open Terminal > New Terminal.
2. Run `npm install` and `npx wrangler login`.
3. Run `npx wrangler d1 create beer-belly-ballers-db`. Copy the real `database_id` from its output into `wrangler.jsonc`, replacing the all-zero placeholder (or confirm Wrangler has already updated the config). If you already created the database, get its ID with `npx wrangler d1 list`.
4. Copy `.dev.vars.example` to `.dev.vars` and replace its example value with a strong unique password. Never share or commit `.dev.vars`.
5. Run `npm run db:local`, then `npm run dev`. Open http://localhost:8787 (or the URL printed in the terminal). The live-mode database starts empty. Sign in from Admin HQ to add real players and matches. Local changes are not automatically deployed.

## Publish to Cloudflare
1. Stop the local server (Ctrl+C). Run `npm run db:remote` to create the live database table. This is safe to rerun; it does not clear data.
2. Run `npm run deploy`, then `npx wrangler secret put ADMIN_PASSWORD` and enter your own strong unique live password when prompted. The password is not in the website code. Admin writes are rejected until the secret is configured.
3. Open the workers.dev address printed by Wrangler. Add real data from the Admin HQ page, or export your local live-mode data and import the backup into the live site. Do not import example data unless you intend it to be public.
4. To update the design later, edit `public/index.html` and run `npm run deploy` again. The D1 database persists across code deployments.

## How it works
- `public/index.html`: responsive black-and-gold website, all styles and browser JavaScript.
- `src/worker.js`: public read API, server-validated admin login and data updates, eight-hour signed admin sessions (kept in browser memory; refreshing signs out), and conflict detection.
- `schema.sql`: D1 database table. The small-club dataset is stored as one versioned JSON record.
- `wrangler.jsonc`: Worker, static assets and D1 binding configuration.

This is a small-club starter project, not a hardened production auth system. Use a long random password (ASCII is simplest), do not reuse your other passwords, and consider Cloudflare rate limiting / Access before wider publicity. All live squad names, fixture details, match notes and statistics are public; use nicknames with players' agreement and do not enter private information. There is no player account, payment feature or separate season filter yet. Export backups regularly. The live site starts empty; demo data is separate. Local data and remote data are separate.
