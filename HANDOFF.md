# Zero Book handoff

For the next developer or agent, with no context needed. Last gone through on 1 January 2027. State of every task: `PROGRESS.md`. Choices and their reasons: `DECISIONS.md`. When an older file disagrees with these two, they win.

Branch: `claude/focused-ptolemy-v6zn6b`. Base: `main`.

Where it can be played: the Mac app from **Actions → Mac app → Artifacts**, and the owner's claude.ai page (`npm run page`). There is no site of our own, no store page and no server online. Range models, skies and textures live in `public/__cursor/assets/`, which is not in git: run `npm run assets` after cloning and after a merge.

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

Vite + TypeScript + Three.js. The game runs without a server; progress lives in `localStorage`, on the Mac in a file. Hash routes, set by `go()` in `src/main.ts`: `#/`, `#/academy`, `#/lesson/<id>`, `#/sandbox`, `#/rifle`, `#/dope`, `#/settings`. Default Turkish nav labels are Eğitim, Poligon, Teçhizat, Defter, and Ayarlar. English labels are Train, Range, Gear, Logbook, and Settings. The default map is the club range. Texas is the outdoor map used for the visual comparison.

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
| `src/game/audio.ts` | Recorded range sounds, their mix, and the delay of sound. |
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

Texas is the outdoor map used for the visual comparison. Club is the covered default range. The ground of every other range is described in `src/data/lands.ts`.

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

Gear page reads `src/data/gear.json`: rifles, scopes, suppressors, mounts, supports. `profileFromLoadout` turns the saved loadout into the live ballistic profile. The gear page can store a chronograph muzzle speed. There is no free custom-rifle form where the player types their own BC, sight height, and click value. The original brief asked for that. Changing rifle, scope, suppressor, laser, mount, or ammo clears the saved zero. Changing baffle count or chronograph speed does the same. Changing bipod, rear bag, feet, surface, click choice, or level does not.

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

## State

Everything that can be done without the owner, an account, a real person, a recording or a real graphics card is done or has its reason in `PROGRESS.md`. What is open, by what it waits for:

| Waits for | What |
| --- | --- |
| Apple Developer account | signing, notarizing, the updater (`The Mac app` below) |
| A host, a mail service, Google and Apple sign-in, Stripe | the server in `server/` is tested against stand-ins only |
| The owner's word on animation and Unreal | people move as they do now; `docs/UNREAL.md`, `docs/port/` |
| A real Mac | frame rates, battery, loudness by ear: `docs/qa-checklist.md` |
| A lawyer, makers of the gear | `docs/legal/`, `docs/compliance.md`, `docs/PARTNERS.md` |
| Instructors, testers, native speakers | `docs/beta.md`, the videos, the last reading of the texts |
| Recordings | the sounds listed in phase 7 of `PROGRESS.md` |

Left out on purpose: live weather, the range campaign, playable wind lessons, wind by height (it would change the frozen ballistics).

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

## The picture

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

- What players may meet is in `docs/known-issues.md`.
- Without a graphics card a picture takes a second or more. Checks stop the drawing with `still()` and paint single frames with `__zb.draw()`. A frame rate measured there says nothing.
- Do not edit `src` while a browser check runs: Vite reloads the page under it.
- Without `npm run assets` the range has missing models.
- `src/main.ts` holds the session and most of the line. New pages go into a file of their own and through `src/later.ts`; `scripts/bundle-size.mjs` holds the first download down.
- A change to `grounds.ts`, `lands.ts` or `maps.ts` changes the exported test figures: `ZB_WRITE=1 npx vitest run src/ballistics/vectors.test.ts`.
- Approximate gear figures stay labelled. Every part needs a source in `data/gear-sources.json`, or a test fails.

## Next steps, in order

1. The owner plays the Mac app on a MacBook and goes through `docs/qa-checklist.md`.
2. Animation and Unreal, once the owner has Xcode and Unreal ready.
3. Accounts one by one: Apple first, then a host.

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

## Newest parts

New on the range: target camera (Setup), turret cap close up with paint line and loose cap ("Kule notu"), spotting scope on key 1, eye box shadow, dust and lamp colour in the tunnel. Checks: `e2e/glass.cjs`, `e2e/cap.cjs`. The club range has call limits in CI (`e2e/perf.cjs`).

New range "Etap sahası" (`field`) with the stage "Numaralı hedefler": props in `src/render/grounds.ts`, `unposted` in `src/data/maps.ts` keeps the distances off the page. Choosing the barricade on any outdoor range now swaps the bench for one.

Lesson "Klik hesabı" has a turret and two sheets (`src/clickBench.ts`). The rifle loads first (`src/render/loadOrder.ts`). `e2e/contrast.cjs [light|dark|"high contrast"]` measures every control in every state.

`VITE_DEMO=1 npm run build` makes the trial version: nine lessons, two ranges, two stages (`src/data/demo.ts`, `e2e/demo.cjs`). `npm run release` packs game, trial, notices and pictures into `release/` with check sums and sends nothing anywhere. `e2e/tour.cjs` plays the fifteen minutes of `docs/investor.md`.

Twenty cards (`PROGRESS.md`): fog `src/render/air.ts`, uneven shine, blotches and puddles `snow.ts`, mirror and tone curve `post.ts`, shake, stop and easing `src/game/feel.ts` with its numbers in `src/data/shotFeel.ts`, readings that leave `src/quietHud.ts`. `world.costs()` names the dearest parts of a picture. Check: `e2e/feel.cjs`.
