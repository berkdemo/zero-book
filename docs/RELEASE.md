# Handing out a build, and going back

Every push builds the Mac app (`Mac app` workflow, artifacts `zero-book-mac` for Apple chips and `zero-book-mac-universal`), the web files and the API. Artifacts are kept for a limited time, so a build that is handed to people is kept as a release.

## Hand out

1. All three workflows are green on the commit, and `docs/qa-checklist.md` has been gone through on a Mac.
2. Raise `version` in `package.json` and in `desktop/package.json`, commit, and tag it: `git tag v0.2.0 && git push origin v0.2.0`.
3. Attach the .dmg, `sbom.json` and `changes.txt` (artifact `zero-book-release-notes` of `Web and API`) to a GitHub release of that tag.
4. The settings page shows version, commit and day. Compare them with the tag.

Nothing is handed out by itself: the owner makes the release.

### Without a certificate

Until the owner has an Apple Developer account the .dmg carries an ad hoc signature. It runs; macOS asks once, because nobody vouches for the maker. Say this next to the download (in Turkish: `docs/MAC-ACILIS.md`):

1. Open the .dmg and drag **Zero Book** to Applications.
2. macOS 14 and older: right-click the app, **Open**, and **Open** again in the question.
3. macOS 15 and newer: double-click the app once and close the message. Then **System Settings → Privacy & Security**, scroll down, **Open Anyway**.

It asks only the first time. Nobody has to type anything in Terminal, and no safety setting of the Mac is switched off. With the certificate the steps fall away: the variables are listed in `HANDOFF.md`.

### Updates

The app holds electron-updater, switched off. It looks for a newer release only when the build carries an address, and `desktop/builder.cjs` writes one only when `ZB_UPDATES=1` and a Developer ID certificate are both there. `desktop/builder.test.js` holds it to that. Nothing is published by a build (`--publish never`).

To switch it on later: build with the certificate and `ZB_UPDATES=1`, then attach the .dmg, the .zip, the two `.blockmap` files and `latest-mac.yml` to the GitHub release.

## Go back

- **Mac app.** Delete the app, drag the one from the earlier release to Applications. `save.json` stays in the app's own folder. A save written by a newer version opens in an older one: unknown fields are left alone and missing ones get their default (`src/game/storage.test.ts`).
- **Web files.** They are static. Put the files of the earlier tag back (`git checkout v0.1.0 && npm ci && npm run assets && npm run build`, then `dist/`). File names carry a hash, so old and new never mix.
- **API.** Stop it, copy the database file, start the build of the earlier tag. Tables only ever gain columns, so an older server reads a newer file. If it does not start, put the copy from before the update back.
- Write in `docs/known-issues.md` what was wrong and which build it was.

## The same build twice

`npm ci` installs exactly what `package-lock.json` names. `npm run build` on one commit gives the same files apart from the day of the build in the main script.
