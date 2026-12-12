BEER BELLY BALLERS — MATCH IMPORT UPDATE
Based on the Vickster update. No backend or database migration needed.
1. In Admin HQ use Export backup before applying changes.
2. Replace public/index.html with the supplied file. Leave all existing other public files (including photos and Google verification) and src/worker.js unchanged.
3. Run npx.cmd wrangler deploy from the existing project root.
4. Refresh the live website (Ctrl+F5) and sign in.
5. Open Import fixtures / results. Open ballers-matches.tsv in VS Code or Notepad, copy all (Ctrl+A, Ctrl+C) and paste it in the importer. Review the proposed changes and save if correct.
The TSV is a snapshot from the supplied league source, as of 6 December 2026. Verify dates and scores against your own club records before publication. Keep it outside public/.
The importer adds absent fixtures/results and upgrades matching upcoming fixtures to completed results. It does not overwrite completed results, player stats, starting totals, or existing fixture details. Conflicting rows are flagged and skipped; resolve manually. It assumes one match per date for safe duplicate detection. Rescheduled fixtures must be corrected manually.
Historical kick-off times and pitch numbers are not in the results table and have not been guessed. All imported games have no individual player stats unless existing records already include them. Avoid counting starting totals twice if entering historic player stats later.
Automatic Powerleague fetching is NOT included or enabled. Obtain permission for automated retrieval and republication or an approved data feed first.
