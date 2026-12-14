# project analysis (read of the code + node tests; nothing here was run in a browser)

## fixed in this pass
- **read cost (draw screen):** it re-read all 500 players every time the auction status changed (about 1000 reads per player, ~500k reads for a full pool; the Firestore free plan allows about 50k reads/day, check Usage in the console). It now reads the pool once and then one document per settled player.
- **stale name hint:** the admin manual-pick box used a cached player list that went stale after a draw. The cache is now dropped when the auction status changes.
- **no way to correct a mistake:** a wrong SOLD/UNSOLD could only be fixed by editing documents by hand. Added "undo last result" (admin, only while nothing is on the block). Tested against the stand-in (sale, unsold, rtm right returned).

## still open (biggest first)
1. **everything is untested in a browser, and the rules are untested.** Do the rounds in README "Firebase setup", then fix what breaks.
2. **reads are open to any signed-in user** (`games/{g}` and its sub-collections). Tightening to "admin or member of that game" is easy but needs the join step to read only the game document first. Not done: it would be a rules change nobody has tested.
3. **auction maths is client-side.** A team manager can write the live auction document. Rules could at least force `bid` to only go up and `bidTeam` to be the writer's own team; not done, same reason as 2.
4. **read cost elsewhere:** Squads, Stats and Results re-read their whole query when a sale happens. Fine for a few viewers, expensive if 10 people sit on those tabs all day. The fix is the same one-document-overlay idea used in draw.
5. **two copies of every screen** (react in `views.js`, vanilla in `app.js`) until the react ones are confirmed; then delete the vanilla ones (about half of `app.js`).
6. leftovers: `js/accounts.js`, `tools/make-account.mjs` (unused; waiting for your ok to delete).
7. data: capped-since-nov-2022, roles and retirements are not verified (see `data/REVIEW.md`).
8. phone numbers are collected but not verified (no SMS); email addresses are not verified either.
