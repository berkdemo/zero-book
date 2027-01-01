# Before a build is handed to people

Copy this list into the release. Every line needs a yes and where to see it.

## The build
- [ ] `npm run release` packed it, and nothing was changed since.
- [ ] `npm ci`, `npm run lint`, `npm run test:coverage`, `npm run build`, `node scripts/check-dist.mjs`, `node scripts/bundle-size.mjs`
- [ ] All workflows green on the commit: Web and API, Browser checks, Mac app
- [ ] `node e2e/release.cjs`: clean profile, no line, second release, inside another page
- [ ] Version raised in `package.json` and `desktop/package.json`, tag set, settings page shows it

## Saves
- [ ] An old save opens (`src/game/storage.test.ts`) and a save of this build opens in the build before
- [ ] A copy of the owner's own save opened by hand

## Material and licences
- [ ] `CREDITS.md` and `THIRD-PARTY.txt` complete, `docs/compliance.md` gone through
- [ ] No sale is open: `SELLING` is false, no live key anywhere

## Playing together
- [ ] `npm run load` report of this build is in `docs/multiplayer-load-test.md`
- [ ] The build before can still talk to the server, or is told to reload

## By hand
- [ ] `docs/qa-checklist.md` on a real Mac
- [ ] Speed on a real graphics card written down, with the machine's name

## Back
- [ ] The build before is kept and was opened once more; the way back is in `docs/RELEASE.md`
- [ ] The owner said yes to this build in writing. Without it nothing goes out.

## Definition of 90%, on 1 January 2027

| Point | State |
|---|---|
| All tasks done or blocked with a reason | no: `PROGRESS.md` |
| Title scene, first shot within 20 s | title in place; the seconds to the first shot are not measured on a real machine |
| 60 / 30 pictures a second at 1920 × 1080 | not measured: no graphics card here |
| Title within 5 s on 50 Mbit/s | yes, 1.5 s at 9 Mbit/s (`e2e/speed.cjs`) |
| First code under 1.5 MB, first assets under 25 MB | code 658 KB packed; assets not counted here |
| Sixty minutes without growing memory | not run here |
| Tests, build, coverage | 455 tests pass and the build works on this branch; coverage is checked in CI |
| STS table within 0.5 cm, ten-load report | yes, tests and `docs/ACCURACY.md` |
| Academy from a fresh profile by machine | not checked here |
| Fifteen rifles in each class | yes, `docs/gear-report.md` |
| A hundred bots for thirty minutes | see the multiplayer rows |
| A hundred testers, 4.7 stars, 80% first lesson | no tester yet |
| No serious accessibility fault, keyboard alone | yes on 14 pages in three themes and five panels; keyboard from the first shots to the academy (`e2e/access.cjs`) |
| Every file with a licence | yes, `scripts/check-dist.mjs` and `CREDITS.md` |
| Release, landing page, store pictures ready for the owner | yes, packed by `npm run release`; pictures still drawn without a graphics card |
