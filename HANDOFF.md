# Zero Book handoff

Written 31 December 2026 so the next developer or agent can continue with no prior context. This file is the status record. `ROADMAP.md`, `DESIGN.md`, and `docs/ux-requirements.md` are the approved feature lists. Where those files and this handoff disagree about what is finished, this handoff wins: several roadmap rows say MVP for work that is only partly playable.

Branch: `claude/focused-ptolemy-v6zn6b`, continued from `cursor/zero-book-mvp-6280`. Base branch: `main`.

Publish status at handoff time: the app is **not live**. `publish-app` proposed the private app `zero-book` and is waiting for the owner to press Publish on the card and accept the publishing terms. There is no live URL until that confirmation finishes. Do not invent one. Range models, HDRIs, and textures live in `public/__cursor/assets/` and are gitignored. A fresh clone does not contain them. Run `npm run assets` to download them (about 60 MB, pinned by sha256) before the range can load, and `publish-app` uploads that folder separately.

## Latest state

- `PROGRESS.md` holds every list with the state of each number. Numbers without a row have not been checked against their wording yet.
- Online matches: pure rules in `src/net/match.ts`, server in `server/live.ts`, page and bar in `src/matchDesk.ts`. Client and server run the same `matchShot()`. `docs/multiplayer.md`, `docs/multiplayer-load-test.md`.
- Accounts, tables, test sales, owner's pages: `server/people.ts`, `boards.ts`, `pay.ts`, `admin.ts`. `docs/backend.md`. Nothing is online, nothing is locked, no live key is taken.
- `src/later.ts` fetches seldom opened pages after the start. A new page with much text or data goes there; `scripts/bundle-size.mjs` holds the first download down.
- Questions from the player's own rifle: `src/data/workbook.ts`. Training sheet: `src/game/training.ts`. A build without brand names: `src/data/plain.ts`.
- After a merge run `npm run assets`: new models may have joined the list.
- New: overcast, rain and snow on every map (`src/render/snow.ts`), spent brass (`src/game/brass.ts`), a free camera for photos.
- New: turrets by number (T, Y), two loads compared, BC from two distances, aim trace on the hit card, replay speed and scrubber.
- Fixed on the way: cant physics (`SOLVER_VERSION` 2), graphics memory kept after a map change, an Unreal header that could not compile.
- New checks: `e2e/phase0.cjs`, `ballistics.cjs`, `loading.cjs` (parts `loading`, `missing`, `memory`), `zeros.cjs`, `aim.cjs`, `groups.cjs`, `instruments.cjs`, `sound.cjs`, `routes.cjs tr`, `routes.cjs en`, `practice.cjs`, `kits.cjs`, `regress.cjs`, `pair.cjs`, `monkey.cjs` (SEED, SECONDS). Do not edit `src` while browser checks run: Vite reloads the page under them.
- The Mac build of `a4e9649` failed because GitHub had no free Mac, not because of the code.

- The title screen is `src/titleScreen.ts`. It draws the live range behind the menu; the range stays loaded when the player starts to shoot.
- `server/` holds the API (accounts, saves, boards, clubs, duels, counts, test payments). It is **not online**. See `server/README.md`.
- `docs/ACCURACY.md` compares the solver with ten published loads. `docs/legal/`, `docs/PARTNERS.md` and `landing/` are drafts.
- Eleven ranges are open (`#/maps`). `src/data/lands.ts` describes the ground of each one, `src/render/tunnelEnv.ts` builds the indoor line, `e2e/maps.cjs` fires on all of them, `e2e/pictures.cjs` takes their pictures.
- Challenge codes (`src/game/challenge.ts`), rifle colours (`src/data/finishes.ts`), units for each reading (`src/game/readouts.ts`), litter (`src/render/litter.ts`), clouds and river mist (`clouds.ts`, `snow.ts`), and recorded range sounds (`CREDITS.md`) came with the backlog.
- The range campaign is not built. Its old "later" line is gone from the title; `src/data/campaigns.ts` is unused.
- Unreal and animation wait for the owner.

## Project goal and target user

Zero Book is a rifle-zeroing trainer. The owner is a sport shooter. An instructor zeroed his Springfield Armory Saint at 50 m. At 100 m he did not understand the click math, chased left-right misses, and ruined the zero. The product teaches zeroing and distance changes with the real gear he owns, first for his own practice, later for a US market (iOS, Android, then Steam).

Audience, all three at once:

- Beginners who have never zeroed alone.
- Intermediate shooters who can zero at one distance and get lost when distance, units, or ammo change.
- Experienced shooters and hunters who want to rehearse a long shot and their exact setup.

Every lesson should start with a plain sentence. The math sits one tap deeper. A later pro mode should be able to hide hints.

The comparison product is Ballastic (`ballasticgames.itch.io/ballastic`). Keep its useful loop: observe, read range and wind, dial, fire, read the miss, correct. Fix its gaps: it has no real zeroing lesson, too much theory too early, tedious one-click dialing, tutorial cards over the scope, metric-only units, and no real equipment. Ballastic is the minimum visual bar. Zero Book does not clear that bar yet.

Owner defaults for this private build: Turkish, metres, centimetres, MOA. English and yards/inches are toggles. A US public build would default to yards, inches, and MOA. That switch is not the current owner default.

Default kit:

- Rifle: Springfield Armory Saint 5.56 M-Lok, 16 in, 1:8 twist, sight height 7.0 cm (2.756 in).
- Ammo: STS .223 Rem FMJ-BT 55 gr, 940 m/s, G1 BC 0.243, 20 °C box table.
- Scope: SIG Sauer Whiskey3 2-7x32, second focal plane, **0.5 MOA** clicks, capped multi-turn turrets, no factory zero stop, parallax fixed near 100 yd.
- Suppressor: AFTactical S44, mounted by default. Maker publishes length 21.5 cm, diameter 4.5 cm, 360 g, 6 separators. POI shift and velocity change are approximate.
- Bipod: Magpul MAG933 M-LOK.

## How to run, build, test, publish

```bash
npm install
npm run dev      # Vite on http://127.0.0.1:4173
npm run assets   # downloads the range media once, see scripts/range-assets.json
npm test         # vitest run
npm run build    # tsc --noEmit && vite build
```

`npm run dev` is what this workspace uses. Behind a proxy with its own certificate, run the asset script with `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=<ca file>`.

The range will look empty if `public/__cursor/assets/range/` is missing. That folder holds HDRIs, glTF/GLB models, and textures. It is listed in `.gitignore` and named in `cursor-app.json` as `"assets": "public/__cursor/assets"`. The texture decoder stays in git under `public/range/basis/`. Loaders in `src/render/range3d.ts`, `src/render/rangeEnv.ts`, and `src/render/gearPreview.ts` read media from `./__cursor/assets/range/...`.

Local storage key: `zerobook.v2`. A saved state without `version: 2` and a `profile` is discarded. Nothing stands between the first launch and the range.

A playable private copy exists as the owner's claude.ai artifact "Zero Book". `npm run page` builds it into `dist-page/`: the host serves no `.glb`, `.hdr` or `.wasm`, so `scripts/build-page.mjs` stores them as JSON. Update that same artifact, do not make a second one. Its frame blocks downloads, printing, and the `prompt` and `alert` boxes, so the DOPE PDF, group picture, typed clicks and "Tık nedir?" do nothing there.

The other route, `publish-app`, when the owner asks:

1. `npm run build` and `npm test` must pass.
2. Commit and push. `publish-app` refuses uncommitted or unpushed work.
3. Keep the packed source under 50 MB gzipped. Large media stays in the gitignored assets folder. Do not commit those binaries: a committed file stays in git history.
4. Call `publish-app` with the running preview URL. A first publish only proposes the app. The owner confirms on the Publish card, chooses who can open it (private is the default), and accepts the terms. This agent cannot set visibility and cannot finish a first publish alone.
5. After it is live, republish only when the owner asks or after a requested app change. Do not republish for documentation-only commits unless asked.

Playwright with SwiftShader captured the range without a crash in the free-aim session, at about one frame per second. Freeze `window.__zb.render` before a capture. No frame rate on a real GPU has been measured. The scope view draws roughly 4.2 million triangles per frame on Texas and 4.4 million on the club range, wide view included.

## The Mac app

The Mac app is the main product; the web build is a demo of the same code. `desktop/` holds only the shell.

```bash
npm run build:mac                  # on a Mac: desktop/out/Zero Book-<version>-arm64.dmg
npm run build:mac -- --universal   # one app for Apple Silicon and Intel
npm run build:mac -- --dir         # only the app folder, for the system you are on; works on Linux for tests
```

The GitHub workflow `.github/workflows/mac.yml` does the first of these on a real Mac at every push, installs the app
out of the `.dmg`, opens it, fires one shot and keeps the `.dmg` for 30 days under **Actions → run → Artifacts → zero-book-mac**.

| What | Where |
| --- | --- |
| Saves, settings, progress | `~/Library/Application Support/ZeroBook/save.json`, the version before in `save.json.bak` |
| Window size and mode, V-Sync | `window.json` in the same folder |
| Log and crash dumps | `~/Library/Logs/ZeroBook/` |
| App files | served from inside the app at `zerobook://app/`; nothing is downloaded while playing |

**Without a certificate** the app is signed ad hoc and macOS stops the first opening. The owner opens it once, sees the
warning, then goes to **System Settings → Privacy & Security → Open Anyway**. On macOS 14 and older, right-click → Open also works.

**Signing and notarizing** need the owner's Apple Developer account. Set these, then run the same command:
`CSC_LINK` and `CSC_KEY_PASSWORD` (Developer ID Application certificate, .p12), `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`.
As GitHub secrets they must be passed to the build step in the workflow; that step does not read any today.

**Updates**: `electron-updater` is in the app and looks at this repository's GitHub releases, but only in a build made with
`ZB_UPDATES=1`. macOS lets an app replace itself only when it is signed, so leave it off until then.

**Stores**: `ZB_STORE=steam` makes the plain app folder without the updater, `ZB_STORE=mas` the Mac App Store package.
Neither store's own services (achievements, cloud saves, sandbox entitlements) are wired in.

Speed: `src/game/pace.ts` holds the frame limit, the battery saver and the choice of preset. The first range visit measures
the machine at Yüksek and picks a preset. The 3D picture has its own resolution; the reticle and all text stay at full Retina.

Not done: WebGPU (every plant, ground, mirage and shadow shader is a WebGL edit; on a Mac WebGL2 already runs on Metal
through ANGLE), KTX2/ASTC for the remaining plain textures, force-click as trigger (Chromium does not report it), real loudness in dB.
A later Unreal port is prepared in `docs/port/`.

## Architecture

Vite + TypeScript + Three.js. No backend. Progress lives in `localStorage`. Hash routes, set by `go()` in `src/main.ts`: `#/`, `#/academy`, `#/lesson/<id>`, `#/sandbox`, `#/rifle`, `#/dope`, `#/settings`. Default Turkish nav labels are Eğitim, Poligon, Teçhizat, Defter, and Ayarlar. English labels are Train, Range, Gear, Logbook, and Settings. The default map is the club range. Texas is the outdoor map used for the visual comparison.

Rules that should stay true:

- Ballistics stay in `src/ballistics/` with no UI imports.
- A shot is assembled in `src/game/rifle.ts` from solver impact plus barrel, parallax, support, and shooter error.
- Lessons, targets, maps, cases, and gear are data.
- New screens use `src/design/tokens.css`. Do not invent a second look.

Shot path: hold the left mouse button, Space, the fire button or the gamepad trigger to press, release to break. `src/game/aim.ts` holds where the rifle points and adds sway and recoil. `src/game/shooter.ts` turns breath, pulse, trigger, and position into the state behind that sway. `src/game/rifle.ts` applies the live zero, turret clicks, and suppressor point-of-impact shift, and adds the reticle angle at the break. The bench draws the hole and the coach line. `turretError` in `dispersion.ts` leaves a hold error out of every turret call.

### Folder and file map

| Path | Role |
| --- | --- |
| `src/main.ts` | App shell, routes, bench session, HUD, lessons flow, gear page, settings. Large. Prefer data changes over growing this file. |
| `src/styles.css`, `src/design/tokens.css` | HUD and page styling. |
| `src/ballistics/solver.ts` | Point-mass G1/G7 trajectory. Coordinates: x downrange, y up, z right. Line of sight is y = 0. Bore starts at y = −sight height. |
| `src/ballistics/atmosphere.ts`, `dragTables.ts`, `units.ts`, `clicks.ts` | Air density, drag tables, unit conversion, click correction text. |
| `src/ballistics/solver.test.ts` | .308 published-table band, STS 55 gr box table, click math. |
| `src/game/rifle.ts` | Live rifle state, zero, clicks, shot assembly. |
| `src/game/shooter.ts`, `support.ts`, `barrel.ts`, `parallax.ts`, `dispersion.ts`, `wind.ts` | Wobble, bipod/bag/sling, cold bore and heat, parallax, group spread, wind. |
| `src/game/turret.ts` | Whiskey3-style capped multi-turn turret. The printed mark repeats every revolution. |
| `src/game/focal.ts` | SFP/FFP behaviour and approximate STS BDC holds. |
| `src/game/audio.ts` | Procedural Web Audio range sounds and impact delay. |
| `src/game/analysis.ts`, `explain.ts`, `scoring.ts`, `replay.ts`, `instruments.ts` | Group shape, miss explanation, ring scores, slow-motion trace, rangefinder/wind-meter error. |
| `src/game/storage.ts` | `zerobook.v2` load/save and loadout migration. |
| `src/render/range3d.ts` | Three.js world, wide camera, magnified scope camera, offscreen scope target, HDRI, carbine load, procedural Whiskey3 / bipod / S44 kit, bench camera. |
| `src/render/rangeEnv.ts` | Terrain height, ground mesh, paths, benches, fence, berm, target stands. |
| `src/render/foliage.ts` | Instanced grass, shrubs, rocks and trees with three detail levels and wind. |
| `src/render/rifleModel.ts` | The rifle with scope, suppressor and bipod, in metres. Shared by the bench and the gear page. |
| `src/game/shotClock.ts` | Shared time of a shot in the air: how long it is shown, where the bullet is, when it lands. No timers. `breakShot` in `main.ts` starts it, `landShot` ends it. |
| `src/data/shotFeel.ts` | Every number of the shot feel. F4 in the game changes them live. |
| `src/game/aim.ts` | Free aim: limits, sensitivity, sway, recoil. |
| `scripts/fetch-range-assets.mjs`, `range-assets.json` | Media download with pinned hashes. |
| `src/render/fov.ts` | Scope field of view and pixels per metre. |
| `src/render/people.ts`, `rangeLife.ts` | The posed shooter; neighbours, officer, cars and props. |
| `src/render/ground.ts`, `hills.ts`, `shadows.ts`, `post.ts` | Meadow floor, far hills, sun shadows, everything between scene and screen. |
| `src/render/reticleArt.ts`, `scopeOptics.ts`, `scope.ts` | Reticle drawing, eye box, mirage, glass overlay. |
| `src/render/textures.ts`, `diagram.ts`, `lessonVisual.ts`, `turretCutaway.ts`, `gearPreview.ts` | Paper faces, lesson diagrams, turret cutaway, gear-page rifle preview. |
| `src/data/gear.json`, `gear.ts` | Equipment database and loadout-to-profile conversion. |
| `src/data/defaults.ts` | Ammo catalogue and the STS box table. |
| `src/data/lessons.ts`, `cases.json`, `targets.ts`, `maps.ts`, `campaigns.ts` | Lesson list, weekly cases, target faces, maps, campaign stubs. |
| `src/i18n/tr.ts`, `en.ts`, `coach.ts`, `index.ts` | Turkish and English UI and coach lines. Default language is Turkish. |
| `src/dope/card.ts` | Printable DOPE card. |
| `src/weather/provider.ts` | Manual atmosphere. Live weather is not wired. |
| `src/import/paperScan.ts`, `src/paperDesk.ts` | Reads a photo of a real target: marks, holes, clicks, log. |
| `public/__cursor/assets/range/` | Gitignored media. |
| `public/range/basis/` | Texture decoder kept in git. |
| `docs/reference/mishen-4-v.jpg` | Owner's real Мішень №4 V photo, reserved for later import. |
| `CREDITS.md` | Audio and asset licences. |

### Solver

`solveZeroAngle` finds the launch elevation that puts the impact on the line of sight at the zero distance. `impactFromZero` then flies that zero to another range. Wind is a vector. Atmosphere is temperature, pressure, humidity, and altitude. The STS lesson path can force the box air: 20 °C, 1013 hPa, 50% RH.

The STS test in `src/ballistics/solver.test.ts` requires the 100 m zero drop to match the box within 0.5 cm at 50, 100, 150, 200, 250, and 300 m. Box drops used by the test: 1.9, 0, 1.8, 8.0, 19.3, 36.7 cm. The same file checks that a 100 m zero is about 1.9 cm low at 50 m, a 50 m zero is about 3.8 cm high at 100 m, and a 2 m/s crosswind matches 1.6 cm at 100 m, 7.1 cm at 200 m, and 17.2 cm at 300 m, each within 0.5 cm. The full printed box table, including 0, 350, and 400 m, is `STS_BOX_TABLE` in `src/data/defaults.ts`.

A separate test band checks a .308 Win 175 gr G7 load against published 100 yd zero drops. That is a solver sanity check, not the owner's load.

### Scene and 3D

`RangeWorld` in `src/render/range3d.ts` owns the canvas. The wide camera draws the bench or the lane. In scope view a second narrow camera renders into an offscreen target, then a circle is blitted over the wide view. The reticle is a separate 2D canvas. `V` or the lane button switches views. Both cameras follow the aim. `setAim` passes yaw, pitch and cant in, and `eyeToTargetM` is the one distance used for camera, reticle and hole.

Texas is the outdoor map used for the visual comparison. Club is the covered default range. Other maps in `src/data/maps.ts` are planned rows and do not open.

Terrain height is `groundHeight` in `src/render/rangeEnv.ts`. The firing point and the car park are graded flat. The firing corridor stays low so the magnified glass does not see a trench. The floor material is `src/render/ground.ts`: two grass photos and bare earth, blended by height, each sampled twice at unrelated sizes. Three rings of hills come from `src/render/hills.ts`. Grass, shrubs, and trees are instanced tevy.dev models in wind.

Each time of day has its own sky photo. `readSky` finds the sun in it, and `lightSun` aims the lamp, the shadows, the sky and the hills from that one point. If you add a sky, use a clear one with a visible sun.

`src/render/shadows.ts` wraps three's CSM and chains it onto our own shader edits. `adopt()` must run every frame, because a lit material that has not joined would take the light of every slice. `src/render/post.ts` does contact shade, focus, glow, tone and grade for the wide view. The scope picture shares only the grade. Never put a material with `transmission` in the scene: three.js then draws the whole range twice.

`src/render/people.ts` poses the shooter each frame from points on the rifle (`RIFLE`), so hands never leave it. A sweep over ±26° pan, −6° to +9° tilt, ±17° lean, with and without recoil, gave 0 mm slip at the grip and constant arm length. `src/render/rangeLife.ts` holds the neighbours, talkers, range officer, cars, bags and brass. Neighbours recoil on the callback of `setFiringLine` in `src/game/audio.ts`, so the gun that is heard is the gun that moves. Prone hides the bench and lays the man on a mat. Sitting, kneeling, standing and barricade still show the bench pose.

The rifle is built in `src/render/rifleModel.ts` from the CC0 carbine plus original scope, suppressor and bipod meshes at their published sizes. The bore line is measured from the barrel, so the parts sit on it. The lane view shows all of them.

### Scope rendering

`scopeFovDeg` in `src/render/fov.ts` fits the paper at 7× and widens by the true Whiskey3 ratio as power drops, up to 24°. The live glass is therefore not always the raw Whiskey3 angle. The scope renders into a half-float 4× MSAA target, and mirage bends that picture in a shader.

### HUD

The range is full window. Coach card sits at the lower left and can collapse with `Dersi kapat` / `Hide lesson`. Collapsed, only the fold button remains. A DOM check on the Texas sandbox found coach `overflow: hidden` and no inner scroll (`scrollHeight - clientHeight === 0`). Distance is a compact picker: current readout, a `<select>`, and a slider that snaps to the map's distances. It is not a row of 13 buttons. Magnification, parallax or the fixed-parallax note, fire, and the lane/scope toggle sit in the same bottom bar. `H` hides the HUD.

The coach card must not cover the scope circle on desktop. Below 960 px it starts folded, the turrets sit in one row above the fire bar, and wind and notes open from a button. An opened lesson covers the glass on a phone and may scroll there, because a long lesson is taller than the screen.

### Lessons, gear, i18n, audio

Lessons in `src/data/lessons.ts`: `safety`, `scope`, `mount`, `bore`, `groups`, `measure`, `clicks`, `fifty-hundred`, `confirm`, `wind`, `suppressor`, `bipod`, `turret-turns`, `reindex`, `loose-mount`, `fouling`, `powder-temp`, `ammo-lot`, `npa`, `mirage`, `turret-dir`, `zero-stop`, `witness`, `cold-confirm`, `travel`, `focal-plane`.

`turret-turns` is **Hocamın sıfırı**. The instructor zeroes the Saint at 50 m and slips both caps to 0. Later the elevation turret is turned to the stop and back to the first 0. The shots miss. The cutaway shows the extra turn. Recovery is counting turns and clicks back from the stop. The turret notebook stores that number.

Gear page reads `src/data/gear.json`: rifles, scopes, suppressors, mounts, supports. `profileFromLoadout` turns the saved loadout into the live ballistic profile. The roster test expects 21 rifles and only the owner's STS 55 gr load among STS rows. The gear page can store a chronograph muzzle speed. There is no free custom-rifle form where the player types their own BC, sight height, and click value. The original brief asked for that. Changing rifle, scope, suppressor, laser, mount, or ammo clears the saved zero. Changing baffle count or chronograph speed does the same. Changing bipod, rear bag, feet, surface, click choice, or level does not.

UI strings are `src/i18n/tr.ts` and `src/i18n/en.ts`. Coach and lesson prose is `src/i18n/coach.ts` plus the bilingual fields on lesson and case data. Default language is Turkish. Keep Turkish plain. Do not add English-only HUD labels.

Audio in `src/game/audio.ts` mixes real recordings (sources in `CREDITS.md`). `RangeMix` also runs on an offline context, which is how levels were measured: bare muzzle about 18 dB over the S44, the next lane's .308 delayed by its distance. Nobody has signed the mix off by ear. There is no spoken "cease fire": no freely licensed recording was found. The voice coach is off by default.

## Data sources and validation

| Item | Value used | Where checked |
| --- | --- | --- |
| STS 55 gr | 940 m/s, G1 0.243, 7.0 cm sight, 100 m zero, box air | `src/data/defaults.ts`, `src/ballistics/solver.test.ts` |
| Whiskey3 | 0.5 MOA, SFP, 2-7x32, 90 MOA travel, 12 MOA/rev, capped, no zero stop | `src/data/gear.json` source note, `src/game/turret.test.ts` |
| Magpul MAG933 | M-LOK, 6.8–10.3 in, 50° tilt, 40° pan | `src/data/gear.json` |
| AFTactical S44 | 21.5 cm, 4.5 cm, 360 g, 6 separators; POI and velocity approximate | `src/data/gear.json`, `src/data/gear.test.ts` |
| Saint | 16 in, 1:8, default rifle id `saint-223` | `src/data/gear.json`, `src/data/gear.test.ts` |

Approximate fields must stay labelled approximate in the UI or the source note. Do not promote an unpublished POI shift, velocity change, sight height, or tracking error to a verified manufacturer number.

Brand names are acceptable in this private trainer. A US sale needs a trademark review or generic names. The database is already data, so that switch should stay a data change.

## Status by requirement

Legend: **DONE** means the behaviour is in the build and was checked by a test or a direct run. **PARTIAL** means code or a lesson exists, but the result is incomplete, unverified on the real play path, or below the visual bar. **NOT STARTED** means there is no playable version.

### Original brief

| Requirement | Status | Notes |
| --- | --- | --- |
| Teach zeroing instead of a pre-zeroed rifle | PARTIAL | Academy lessons exist from scope knowledge through confirm, plus the 50 to 100 m lesson. The full manual track has not been replayed end to end in this handoff. |
| Real gear with specs that change ballistics | PARTIAL | Saint, STS, Whiskey3, S44, and MAG933 drive the default profile. Many other roster rows have approximate sight heights. |
| Manual zeroing lessons 1–8 | PARTIAL | Lessons `scope`, `mount`, `bore`, `groups`, `measure`, `clicks`, `fifty-hundred`, and `confirm` are in `lessons.ts`. Treat them as implemented, not as a freshly verified playthrough. |
| Tool-assisted track: bore sighter, calculator, chronograph, spotting scope, target camera | PARTIAL | Chronograph truing, instrument error, and a ballistic card exist in the gear/bench UI. A separate spotting-scope optic and a wireless target camera do not. |
| Free sandbox, save zero, DOPE book | DONE | Sandbox, saved zero, and logbook are routes. Default map is the club range. PDF export of the DOPE book is not done. Printable card exists. |
| Custom profile: typed velocity, BC, sight height, click value | NOT STARTED | Catalogue rows plus a chronograph muzzle-speed field. No free numeric custom rifle. |
| Academy lessons 9 and 10: zero for different purposes, and re-zero events | PARTIAL | Gear page has a zero-distance chooser. Lessons `suppressor`, `ammo-lot`, `powder-temp`, and `loose-mount` cover some re-zero events. They are not the brief's named lessons 9 and 10. |
| Pro mode with no hints | PARTIAL | Settings can turn guided mode off. There is no separate Guided / Standard / Pro campaign rule set. |
| Campaigns: range, hunting, qualification | NOT STARTED | `campaigns.ts` is a stub list. No hunting or qualification play. |
| Point-mass G1/G7 solver with atmosphere and wind | DONE | Solver and STS tests pass. |
| Spin drift, Coriolis, multi-zone wind | NOT STARTED | Do not add these before the visuals. |
| Dispersion, cold bore, barrel heat, cant | PARTIAL | Modules exist and feed the shot. Not re-verified shot by shot here. |
| Unity/Godot mobile build, 60 fps phones | NOT STARTED | Current app is a web Three.js trainer. |
| Yards default for US | PARTIAL | Units toggle exists. Owner default remains metric Turkish. |

### 20 roadmap features

| # | Feature | Status |
| --- | --- | --- |
| 1 | Photo of a real target, hole detect, click call | Done: `src/import/paperScan.ts`, page `#/paper`. |
| 2 | Live weather | NOT STARTED. Manual atmosphere only. |
| 3 | Group-shape error analysis | PARTIAL. `src/game/analysis.ts` and tests exist. |
| 4 | Trigger and breathing drills without a live cartridge | NOT STARTED as a separate drill mode. |
| 5 | Real target papers at exact sizes | DONE as data and bench faces: grid, zero, Мішень №4 V, ISSF 50 m, NRA, NRA SR-1, IPSC, and steel. |
| 6 | Shooting positions and wobble | PARTIAL. Position picker and `shooter.ts` exist. |
| 7 | Bipod, rear bag, sling | PARTIAL. Support model and bipod lesson exist. |
| 8 | Cold bore and barrel heat | PARTIAL. `barrel.ts` exists. |
| 9 | Parallax and eye position | PARTIAL. Whiskey3 parallax is fixed; the bench still has an eye slider. |
| 10 | Wind-reading lesson | PARTIAL. Lesson `wind` exists. |
| 11 | Spotter mode / two players | NOT STARTED. |
| 12 | Daily plan, chart, streak | NOT STARTED. |
| 13 | Printable DOPE card | PARTIAL. Print view exists. Not rechecked on paper. |
| 14 | Voiced cues, Turkish and English | PARTIAL. Speech coach exists. Not ear-checked here. |
| 15 | Slow-motion shot replay | PARTIAL. Replay strip exists. |
| 16 | Range estimation with the reticle | NOT STARTED as a lesson. |
| 17 | Two loads or two scopes, same wind | NOT STARTED as a comparison mode. |
| 18 | Certificates | NOT STARTED. `lessonsDone` is only a completion list. |
| 19 | Detailed Saint model with magazine, safety, bolt hold-open | PARTIAL. A CC0 carbine GLB is on the bench. Those mechanisms are not interactive. |
| 20 | Safety lesson | DONE as an optional academy lesson. It does not gate play. |

### 50 UX rules

`docs/ux-requirements.md` marks many rules MVP. This handoff is stricter.

DONE or close enough to use: 5 safety in the background; 8 condensed display font and tabular numbers; 12 scope view with HUD hide; 28 coach card beside the scope; 31 four main areas plus settings; 34 settings for units, hand, eye, sensitivity; 35 continue on home; 37 owner metric default with a units toggle; 45 hit markers are not colour-only; 46 large text; 49 left-handed layout; 50 works offline as a local web app.

PARTIAL: 6 and 9 range feel and real textures — Texas now shows lawn, sky, trees, and a bench, and it still looks like a prototype; 7 warm outdoor look — menus are dark glass, not a finished outdoor brand; 10 dark and light mode; 11 icon set; 13–15 turret click, caps, hold-to-dial, typed clicks, undo; 17–19 breath, pulse, trigger, wind in the scene; 20 mirage; 21 delayed steel ding; 23–27 group feedback, size, comparison, clock analysis; 29 skip / I know this; 30 glossary; 33 leather logbook; 38 US terms; 39 range commands; 47 keyboard, mouse, gamepad; 48 time to first interaction.

NOT STARTED: 1 sixty-second first shot with no menus; 2 experience question; 3 searchable rifle pick in the first two minutes; 4 guest play and later Apple/Google sign-in; 16 DOPE tape on the scope; 22 separate spotting-scope key; 32 gun-safe gear view; 36 campaign map cards; 40 price and where-to-buy; 41–44 store, monetization, share, leaderboard. Wyoming and the other ranges stay closed.

### 25 market features

PARTIAL and in the bench in some form: 1 post-miss side and top view; 2 turret box test; 3 chronograph truing; 4 instrument error bands; 5 positions and supports; 6 time of day; 9 delayed steel ding; 13 gamepad; 14 Texas targets from 400 m through 2000 m; 18 rangefinder and wind meter on the card; 19 hole trace; 20 voice coach; 22 split time.

NOT STARTED: 7 timed strings; 8 leaderboard; 10 real elevation maps; 11 career mode; 12 two-player spotter; 15 hunting; 16 walkable armory; 17 range builder; 21 drill library; 23 par timer; 24 calendar log; 25 photograph a real target and compare.

Texas 2000 m readability was a previous fix. It was not recaptured in this handoff.

### 17 extra features

PARTIAL: 1 reindex lesson; 2 click log; 3 loose rings; 4 fouling; 5 powder temperature; 6 ammo lot; 9 natural point of aim; 10 mirage lesson; 11 bubble level; 12 best-group ghost; 14 left-handed and colour-safe setting; 15 PNG export of a group; 16 ammo cost counter.

NOT STARTED: 7 owner's own range map (placeholder row only); 8 competition mode; 13 instructor mode; 17 state hunter-education lessons. MP4/GIF export is not started.

### 12 US pain-point features

PARTIAL: 1 click-value acknowledgement before play; 2 turret direction lesson; 3 warning against chasing one shot; 4 homemade zero-stop lesson; 5 witness marks; 6 zero-distance chooser; 7 yards/inches and MOA/IPHY note; 8 elevation travel and 20 MOA base; 9 start at 25 m to get on paper; 10 cold-bore confirmation; 11 troubleshooting wizard; 12 Real Cases pipeline in `src/data/cases.json`. Four cases are present: lost turn, one-shot chase, cleaned bore, and slipped scope.

These are in the lesson list or bench flow. They were not replayed one by one for this handoff.

### Gear builder, rifle roster, turret lesson, audio, focal plane, safety

| Item | Status | Notes |
| --- | --- | --- |
| Gear builder and rifle roster | PARTIAL | Gear page lists the JSON roster and builds a profile. Not a gun-safe 3D rack. |
| Hocamın sıfırı (`turret-turns`) | PARTIAL | Lesson, cutaway, and turret notebook exist. Not replayed in this handoff. |
| Realistic layered audio | PARTIAL | Procedural layers are coded. Only the delay math is tested. |
| SFP / FFP | PARTIAL | Lesson `focal-plane`, reticle art, and focal tests exist. |
| Safety in the background | DONE | Optional academy lesson. No safety gate before the range. Click-value acknowledgement still appears once. |
| Free aiming | DONE in code and driven in a browser | See the next section. The feel has not been judged by a person. |
| Ballastic-beating visuals | NOT DONE | Much closer, but never compared side by side. See "Visual gaps". |

## Free aiming

The owner said the scope was static. It now aims freely.

| Input | Aim | Fire | Other |
| --- | --- | --- | --- |
| Mouse | Click the glass, then move | Left button | Wheel: power. Right button: scope in and out. Shift: hold breath. Esc: release |
| Keyboard | W A S D | Space | Q E: lean. C: scope in and out. Arrows: turrets |
| Gamepad | Either stick | RT | LT: scope. LB RB: lean. X or a pressed stick: breath. Y A: power. D-pad: turrets |
| Touch | Drag the glass | Fire button | |

- The bipod allows 20° of pan to each side and 25° of cant to each side, the MAG933 limits.
- Recoil kicks the view and leaves about 30% of the kick behind, so the player must re-acquire.
- A session starts with the reticle off the target.
- Sway and recoil sizes in `aim.ts` are teaching approximations, not measured data.

Driven with Playwright on 31 December 2026: pointer lock, mouse, wheel, right button, breath, lean, pan limit, firing while locked, no shot when the pointer is lost, dragging the group marker, a simulated gamepad and simulated touch. Holes landed at the reticle plus normal dispersion. A real gamepad, a real phone and the feel of the sway were not tried.

## Round 2 brief: status

All five items are built, one commit each: reticle, targets, audio, shooter and populated range, picture.

- The default reticle is the numbered MOA cross. The scope's own reticle, the dot grid and the 1 m bars are in Settings.
- Мішень №4 V hangs on every lane, with its 10-ring at 100 mm as measured on the maker's 1 cm grid. The older code used 50 mm.
- `V` steps through scope, bare eye, bench from the front, bench from the side. Every key is in `src/game/controls.ts`.

### Picture presets

| Preset | Pixels | Shadows | Contact shade | Edges | Draws / triangles, Texas 100 m scope view |
| --- | --- | --- | --- | --- | --- |
| Düşük | 1× | none | no | canvas AA | 1,100 / 2.3 M |
| Orta | up to 1.25× | 2 slices, 1024 | no | MSAA 2× | 2,400 / 4.1 M |
| Yüksek | up to 1.5× | 3 slices, 2048 | 12 samples | MSAA 4× | 2,800 / 5.3 M |
| Çok yüksek | up to 2× | 4 slices, 3072, near grass casts too | 20 samples | MSAA 8× | 3,800 / 8.9 M (300 m) |

**Frame rate on a real graphics card is not measured.** The machine that built this has none. The FPS badge is in Settings. When the rate falls under 50, the game lowers resolution down to 60 % before it drops frames; the badge shows the share in use.

### What a browser build does not do

- It stays on WebGL2. WebGPU alone would not improve the picture, and every plant, ground, mirage and shadow shader here is a WebGL shader edit that would need rewriting. That was not started.
- No ray-traced light, no bounce light from the ground, no virtual geometry. Trees are game-grade models with visible leaf cards in the 7× glass. People are good mid-detail scans, not film doubles.
- The word "Call of Duty" stays a direction, not a claim. No side-by-side with Ballastic exists either: reference frames `081.webp` and `079.webp` are not in this repo.

### If the browser is not enough: Unreal Engine 5 or Unity

| | This browser build | Unreal Engine 5 | Unity (HDRP) |
| --- | --- | --- | --- |
| Picture ceiling | Good mid-range game | Highest: Lumen, Nanite, MetaHuman | High, more hand work |
| Reach | Link, any computer, phone | Large PC download; phones need a second, simpler look | PC and console; phones need URP, a second look |
| Rough effort for one experienced developer | done | 4 to 7 months | 3 to 6 months |
| Carries over | – | Data, texts, sounds, models, rules | The same |

The effort figures are estimates, not quotes. Reusable as they are: `src/data/*.json`, targets, lesson texts, sounds, models. Reusable after translation to C++ or C#, with the existing tests as the check: solver, aim, dispersion, coach. Not reusable: everything in `src/render` and the HUD. Start a port only if the owner asks.

Still weak in the picture:

1. Tree leaves look like cards in the 7× glass.
2. The club roof underside is nearly black from the player's seat.
3. The shooter's left hand is a fist beside the rear bag, not pressed into it.

## Known bugs and traps

- Software WebGL crashed under readback in an earlier environment. A white canvas is a dead GPU process, not a game state.
- Range media is gitignored. Without `npm run assets` a clone has a range with missing models and textures. The old URLs under `/range/models` now fall through to `index.html`.
- Sky, plants, people and props load after the first frames. A screenshot taken too early misses them.
- The lane button's accessible click was unreliable under automation. The `V` key toggles the same view.
- `scopeFovDeg` is not always the raw Whiskey3 FOV. Paper size can widen or cap the glass.
- First publish is waiting on the owner. Until they confirm, there is no live link.
- `docs/ux-requirements.md` and `ROADMAP.md` overstate visual completion. Photographic range plates are not done.
- Approximate gear numbers can be mistaken for published specs. Keep the source notes.
- `src/main.ts` is a single large UI file. A careless edit can break lessons, sandbox, and gear together.
- Service worker registration is skipped on localhost. Offline behaviour on a published host was not retested here.

## Next steps, in order

The owner limited round 2 to its five items. Do not add features beyond them without asking.

1. **Owner tries it on a real computer.** Read the FPS badge on each preset, judge recoil and sway, and listen to the mix. If Yüksek is slow, lower plant counts in `src/render/foliage.ts` first, then shadow slices in `QUALITY`.
2. **Side-by-side against Ballastic**, once the owner sends the two frames.
3. Only after that: replay the academy with free aim, check the layout on a real phone, then the untouched roadmap items.

## Asset sources and licences

See `CREDITS.md`.

- Poly Haven CC0: worn grass, dirt, gravel, plank, hessian, three sky HDRIs.
- tevy.dev CC0: grass, shrubs, rocks, trees, cars, tripod, bags, bins and other props.
- Microsoft Rocketbox, MIT: every person and the idle, talk and walk clips. The licence file must ship with them.
- ambientCG CC0 Grass004: Texas lawn maps (`grass_lawn_*`).
- tevy.dev CC0 assault rifle, full-detail LOD0: bench carbine. Scope, suppressor, and bipod meshes are original to this trainer.
- Audio: recordings listed one by one in `CREDITS.md`.
- Fonts actually imported: Barlow Condensed, Source Sans 3, Caveat, via Fontsource.
- Three.js for the range.

Brand names in `gear.json` are for the private trainer.

## Design rules

- Ballastic is the minimum visual bar. Free aiming and the visual gaps come before any other new feature.
- The shooting view is the 3D range. HUD cards are dark, minimal, translucent glass with one brass accent. The scope circle stays clear. `DESIGN.md` still describes paper menu cards and a photographic range; the later presentation rebuild moved the range HUD to dark glass. If those two disagree, the owner's later visual request wins: dark minimal HUD, and Ballastic as the bar.
- Turkish copy stays plain. The owner plays in Turkish. English is the second language.
- Do not add other features before free aiming and the visuals.
- Coaching never covers the scope. Distance stays a compact picker. The lesson card stays collapsible and must not grow an inner scrollbar.
- Do not invent a second colour system. Tokens live in `src/design/tokens.css`.
- Do not rewrite the solver, the profile schema, or the range session to add a lesson. New lessons and weekly cases are data.
- Hunting follows no country's law and shows blood; the owner asked for both. No people as targets.
- This private build may use the owner's real brand names. Say so before any public US launch.

## Checks

- `npm test` runs the unit tests, `npm run test:coverage` also holds the floors (90% of the ballistics lines, 75% of the game state). `npm run lint` must be silent.
- `e2e/*.cjs` play the game in a browser. The nightly workflow runs them; a failed one leaves a picture for two weeks.
- `e2e/scenes.cjs` compares nine fixed scenes with `e2e/scenes.json`. After a wanted change of the picture: `--update`.
- `e2e/soak.cjs 60` changes ranges for an hour and fails when shapes, pictures or memory pile up.
- `docs/RELEASE.md` tells how to hand out a build and how to go back to the one before.

## What the next session should open first

1. This file.
2. `CREDITS.md` and `cursor-app.json`, so the assets folder is not "cleaned up" back into git.
3. `src/render/rangeEnv.ts` and `src/render/range3d.ts` for the visual work.
4. A fresh Texas sandbox capture after assets load, then the lane view.

The owner wants to play. The trainer runs, the tests pass, and the rifle aims freely. The range has not been compared with Ballastic, nobody has judged the feel on real hardware, and the private publish still needs the owner's confirmation.

## 1 January 2027, evening

New on the range: target camera (Setup), turret cap close up with paint line and loose cap ("Kule notu"), spotting scope on key 1, eye box shadow, dust and lamp colour in the tunnel. Checks: `e2e/glass.cjs`, `e2e/cap.cjs`. The club range has call limits in CI (`e2e/perf.cjs`).

New range "Etap sahası" (`field`) with the stage "Numaralı hedefler": props in `src/render/grounds.ts`, `unposted` in `src/data/maps.ts` keeps the distances off the page. Choosing the barricade on any outdoor range now swaps the bench for one.

Lesson "Klik hesabı" has a turret and two sheets (`src/clickBench.ts`). The rifle loads first (`src/render/loadOrder.ts`). `e2e/contrast.cjs [light|dark|"high contrast"]` measures every control in every state.
