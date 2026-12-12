BEER BELLY BALLERS - PLAYER PHOTOS UPDATE
Based on the Team Sheet Builder update.
1. Back up player/match data in Admin HQ. Copy your project folder if desired.
2. Copy public/index.html, src/worker.js and player-photos.sql into the corresponding paths in your existing project. Do not replace wrangler.jsonc, staff photos, or Google verification files.
3. In the project root, run:
   npx.cmd wrangler d1 execute DB --remote --file=player-photos.sql
   Confirm when asked. This adds a photo table and cleanup trigger, not a new database.
4. Run: npx.cmd wrangler deploy
5. Refresh the live site (Ctrl+F5). Admin HQ > Manage squad > Add photo / Change photo. Select a JPG, PNG or WebP, review the automatically cropped preview, Save photo. Remove photo is available after uploading. For new players, save the player first.
Photos are public and displayed on squad cards, profiles, leading player cards, and starting/bench team-sheet cards. Only upload with permission. Images are stored separately in D1; existing JSON backups do not contain images. A full D1 backup/export is needed to back up photographs. Removing a player also removes their photo.
For local development, run npx.cmd wrangler d1 execute DB --local --file=player-photos.sql before npm.cmd run dev (initialise the local database first if needed).
Tests: JavaScript syntax and SQLite migration/API tests passed. Browser navigation was blocked by the test environment. Not deployed to your Cloudflare account.
