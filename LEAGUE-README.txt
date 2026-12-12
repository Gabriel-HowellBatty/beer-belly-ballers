BEER BELLY BALLERS - LEAGUE TABLE UPDATE

1. Export your existing club backup in Admin HQ before installing.
2. Replace public/index.html and src/worker.js in your existing project.
3. Keep all other files, including staff photos, Google verification file,
   wrangler.jsonc, and existing player photo database table.
4. Run npx.cmd wrangler deploy and hard refresh (Ctrl+F5).
5. Open League Table. Admin HQ > Manage league results lets you choose a
   matchweek and enter scores, including corrections. Save once per week.
6. Add league fixture allows future dates beyond the original schedule.

The official table as of 30 Nov 2026 is the baseline. All 70 historical
results are for reference and are not counted again. The 20 upcoming
fixtures are included. New results use 3 points per win, 1 per draw;
ordering uses points, goal difference, goals scored, then baseline order.
Ballers scores are read from the existing club match record; entering a
Ballers score in the league editor updates or creates that record. The
match's player stats and team sheet are preserved. For individual stats,
edit the existing Ballers match as normal. Blank score pairs leave existing
records unchanged. No new SQL migration is required, provided the prior
player photos update was installed. Historical table corrections and team
changes are not supported by this version. Manual updates, no scraping.
