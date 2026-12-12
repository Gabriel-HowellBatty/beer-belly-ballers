BEER BELLY BALLERS — TEAM SHEET UPDATE

Back up club data in Admin HQ before updating.
Copy public/index.html and src/worker.js into the corresponding existing folders.
Keep all other files, especially wrangler.jsonc, the Google verification file,
gaffa.webp and vickster.webp. No database migration or new secrets are needed.
Deploy from the existing project with: npx.cmd wrangler deploy
Refresh the site and sign into Admin HQ. Under Manage matches, choose Create team
sheet on a fixture (also available from the Fixtures page when signed in).
Select a formation, choose the six starters, add substitutes and save.
Formation numbers exclude the goalkeeper. Blank positions are permitted.
The saved sheet is public. It remains on the match after entering a final result.
Selection never records an appearance or any individual statistic.
The silhouette card can later support local images in public/players/; no photo
upload UI is included in this update.
