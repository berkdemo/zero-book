# Zero Book handoff

Written 31 December 2026 so the next developer or agent can continue with no prior context. This file is the status record. `ROADMAP.md`, `DESIGN.md`, and `docs/ux-requirements.md` are the approved feature lists. Where those files and this handoff disagree about what is finished, this handoff wins: several roadmap rows say MVP for work that is only partly playable, and the range visuals are not done.

Branch: `cursor/zero-book-mvp-6280`. Last code commit before this handoff: `b5988f3` (`Rebuild the outdoor range and keep its media publishable`). Base branch: `main`.

Publish status at handoff time: the app is **not live**. `publish-app` proposed the private app `zero-book` and is waiting for the owner to press Publish on the card and accept the publishing terms. There is no live URL until that confirmation finishes. Do not invent one. Range models, HDRIs, and textures live in `public/__cursor/assets/` and are gitignored. A fresh clone does not contain them. They must be present locally before the range can load, and `publish-app` uploads that folder separately.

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
npm test         # vitest run
npm run build    # tsc --noEmit && vite build
```

`npm run dev` is what this workspace uses. The production build passed on 31 December 2026, and `npx vitest run` passed 11 files and 39 tests.

The range will look empty if `public/__cursor/assets/range/` is missing. That folder holds HDRIs, glTF/GLB models, and textures. It is listed in `.gitignore` and named in `cursor-app.json` as `"assets": "public/__cursor/assets"`. Decoder scripts stay in git under `public/range/draco/` and `public/range/basis/`. Loaders in `src/render/range3d.ts`, `src/render/rangeEnv.ts`, and `src/render/gearPreview.ts` read media from `./__cursor/assets/range/...`.

Local storage key: `zerobook.v2`. A saved state without `version: 2` and a `profile` is discarded. First launch asks the player to acknowledge the Whiskey3 click value. Safety is not a play gate.

Publish, when the owner asks:

1. `npm run build` and `npm test` must pass.
2. Commit and push. `publish-app` refuses uncommitted or unpushed work.
3. Keep the packed source under 50 MB gzipped. Large media stays in the gitignored assets folder. Do not commit those binaries: a committed file stays in git history.
4. Call `publish-app` with the running preview URL. A first publish only proposes the app. The owner confirms on the Publish card, chooses who can open it (private is the default), and accepts the terms. This agent cannot set visibility and cannot finish a first publish alone.
5. After it is live, republish only when the owner asks or after a requested app change. Do not republish for documentation-only commits unless asked.

This workspace's headed Chrome check used SwiftShader. That GPU path crashed several times (`GPU process exited unexpectedly`, `exit_code=512`) after canvas readback. Capture with `ffmpeg -f x11grab` on `DISPLAY=:1`. Do not use CDP screenshots. A white or black canvas after a crash needs a fresh Chrome profile.

## Architecture

Vite + TypeScript + Three.js. No backend. Progress lives in `localStorage`. Hash routes, set by `go()` in `src/main.ts`: `#/`, `#/academy`, `#/lesson/<id>`, `#/sandbox`, `#/rifle`, `#/dope`, `#/settings`. Default Turkish nav labels are Eğitim, Poligon, Teçhizat, Defter, and Ayarlar. English labels are Train, Range, Gear, Logbook, and Settings. The default map is the club range. Texas is the outdoor map used for the visual comparison.

Rules that should stay true:

- Ballistics stay in `src/ballistics/` with no UI imports.
- A shot is assembled in `src/game/rifle.ts` from solver impact plus barrel, parallax, support, and shooter error.
- Lessons, targets, maps, cases, and gear are data.
- New screens use `src/design/tokens.css`. Do not invent a second look.

Shot path: hold Space or the fire control to press, release to break. `src/game/shooter.ts` turns breath, pulse, trigger, and position into a wobble. `src/game/rifle.ts` applies the live zero, turret clicks, and suppressor point-of-impact shift. The solver returns the impact. The bench draws the hole and the coach line.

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
| `src/render/rangeEnv.ts` | Terrain height, ground mesh, benches, berm, instanced grass, shrubs, trees. |
| `src/render/fov.ts` | Scope field of view and pixels per metre. |
| `src/render/reticleArt.ts`, `scopeOptics.ts`, `scope.ts` | Reticle drawing, eye box, mirage, glass overlay. |
| `src/render/textures.ts`, `diagram.ts`, `lessonVisual.ts`, `turretCutaway.ts`, `gearPreview.ts` | Paper faces, lesson diagrams, turret cutaway, gear-page rifle preview. |
| `src/data/gear.json`, `gear.ts` | Equipment database and loadout-to-profile conversion. |
| `src/data/defaults.ts` | Ammo catalogue and the STS box table. |
| `src/data/lessons.ts`, `cases.json`, `targets.ts`, `maps.ts`, `campaigns.ts` | Lesson list, weekly cases, target faces, maps, campaign stubs. |
| `src/i18n/tr.ts`, `en.ts`, `coach.ts`, `index.ts` | Turkish and English UI and coach lines. Default language is Turkish. |
| `src/dope/card.ts` | Printable DOPE card. |
| `src/weather/provider.ts` | Manual atmosphere. Live weather is not wired. |
| `src/import/targetPhoto.ts` | Placeholder for later photo import. The bench does not read a photo yet. |
| `public/__cursor/assets/range/` | Gitignored media. |
| `public/range/draco/`, `public/range/basis/` | Decoder scripts kept in git. |
| `docs/reference/mishen-4-v.jpg` | Owner's real Мішень №4 V photo, reserved for later import. |
| `CREDITS.md` | Audio and asset licences. |

### Solver

`solveZeroAngle` finds the launch elevation that puts the impact on the line of sight at the zero distance. `impactFromZero` then flies that zero to another range. Wind is a vector. Atmosphere is temperature, pressure, humidity, and altitude. The STS lesson path can force the box air: 20 °C, 1013 hPa, 50% RH.

The STS test in `src/ballistics/solver.test.ts` requires the 100 m zero drop to match the box within 0.5 cm at 50, 100, 150, 200, 250, and 300 m. Box drops used by the test: 1.9, 0, 1.8, 8.0, 19.3, 36.7 cm. The same file checks that a 100 m zero is about 1.9 cm low at 50 m, a 50 m zero is about 3.8 cm high at 100 m, and a 2 m/s crosswind matches 1.6 cm at 100 m, 7.1 cm at 200 m, and 17.2 cm at 300 m, each within 0.5 cm. The full printed box table, including 0, 350, and 400 m, is `STS_BOX_TABLE` in `src/data/defaults.ts`.

A separate test band checks a .308 Win 175 gr G7 load against published 100 yd zero drops. That is a solver sanity check, not the owner's load.

### Scene and 3D

`RangeWorld` in `src/render/range3d.ts` owns the canvas. The wide camera draws the bench or the lane. In scope view a second narrow camera renders into an offscreen target, then a circle is blitted over the wide view. The reticle is a separate 2D canvas. `V` or the lane button switches views.

Texas is the outdoor map used for the visual comparison. Club is the covered default range. Other maps in `src/data/maps.ts` are planned rows and do not open.

Terrain height is `groundHeight` in `src/render/rangeEnv.ts`. The firing corridor stays low so the magnified glass does not see a trench. Side hills start far enough out that the 100 m glass stays open. The backstop is a grassy berm just behind the paper. Grass, shrubs, and trees are instanced Poly Haven models, loaded asynchronously. The first seconds after load can show bare ground and a flat sky until HDRI and plants arrive.

The carbine is `carbine.glb`. Scope, suppressor, and bipod are procedural meshes parented to that model in `attachKit`. They are readable only when the bench camera is close enough. The last verified bench screenshot, before the closer camera change, showed the rifle small on the right of the bench with sandbags in front. The closer camera (`fov` 34, position about `(-0.92, 1.06, 1.08)`) was coded and the sandbags were moved to the far side, but that framing was not successfully recaptured before this handoff. Treat the bench rifle as partial.

### Scope rendering

Whiskey3 field of view is interpolated in `src/render/fov.ts` from 47.2 ft at 2× to 13.6 ft at 7×, per 100 yards. The gear source note says 47.1 ft and 13.8 ft; the renderer and the note are not the same pair. `scopeFovDeg` then keeps the paper readable and leaves room around it, so the live glass is not always the raw Whiskey3 angle. At 100 m and 7× on the grid paper, the live glass measured about 2.05°. `SCOPE_RADIUS` is 0.36 of the shorter canvas side. The reticle is drawn at a true subtension for the current focal plane. Scope overlay code covers eye relief, parallax blur, glass tier, mirage, and illumination. Verify those overlays on a real GPU before calling them finished; this workspace only had software WebGL.

### HUD

The range is full window. Coach card sits at the lower left and can collapse with `Dersi kapat` / `Hide lesson`. Collapsed, only the fold button remains. A DOM check on the Texas sandbox found coach `overflow: hidden` and no inner scroll (`scrollHeight - clientHeight === 0`). Distance is a compact picker: current readout, a `<select>`, and a slider that snaps to the map's distances. It is not a row of 13 buttons. Magnification, parallax or the fixed-parallax note, fire, and the lane/scope toggle sit in the same bottom bar. `H` hides the HUD.

The coach card must not cover the scope circle. That was true in the desktop captures. Phone layout was not rechecked in this handoff pass.

### Lessons, gear, i18n, audio

Lessons in `src/data/lessons.ts`: `safety`, `scope`, `mount`, `bore`, `groups`, `measure`, `clicks`, `fifty-hundred`, `confirm`, `wind`, `suppressor`, `bipod`, `turret-turns`, `reindex`, `loose-mount`, `fouling`, `powder-temp`, `ammo-lot`, `npa`, `mirage`, `turret-dir`, `zero-stop`, `witness`, `cold-confirm`, `travel`, `focal-plane`.

`turret-turns` is **Hocamın sıfırı**. The instructor zeroes the Saint at 50 m and slips both caps to 0. Later the elevation turret is turned to the stop and back to the first 0. The shots miss. The cutaway shows the extra turn. Recovery is counting turns and clicks back from the stop. The turret notebook stores that number.

Gear page reads `src/data/gear.json`: rifles, scopes, suppressors, mounts, supports. `profileFromLoadout` turns the saved loadout into the live ballistic profile. The roster test expects 21 rifles and only the owner's STS 55 gr load among STS rows. The gear page can store a chronograph muzzle speed. There is no free custom-rifle form where the player types their own BC, sight height, and click value. The original brief asked for that. Changing rifle, scope, suppressor, laser, mount, or ammo clears the saved zero. Changing baffle count or chronograph speed does the same. Changing bipod, rear bag, feet, surface, click choice, or level does not.

UI strings are `src/i18n/tr.ts` and `src/i18n/en.ts`. Coach and lesson prose is `src/i18n/coach.ts` plus the bilingual fields on lesson and case data. Default language is Turkish. Keep Turkish plain. Do not add English-only HUD labels.

Audio is procedural in `src/game/audio.ts`. `CREDITS.md` lists the layers. The only automated audio test checks impact delay: time of flight plus the sound's return trip. Nobody has signed off the sounds by ear in this handoff.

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
| 1 | Photo of a real target, hole detect, click call | NOT STARTED. `src/import/targetPhoto.ts` is a stub. |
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
| Ballastic-beating visuals | NOT DONE | See the next section. |

## Top-priority gameplay gap: fixed scope

The owner says the scope is static: the player shoots through a fixed, centered scope view. Ballastic does not work that way.

Required:

- Free aiming with mouse (pointer lock) and gamepad stick. The player moves the rifle and scope across the 3D landscape to find and acquire the target.
- The scope view pans over the world.
- Natural sway from breath, pulse, and muscle tremor moves the reticle continuously. Bipod, bag, position, and breath hold reduce that sway.
- Sensitivity scales with magnification: faster at 2×, slower at 7×.
- Bipod mode allows limited pan and cant, within the Magpul MAG933 limits.
- Optional scope-in from a wide unscoped view.
- Recoil kicks the view, and the player must re-acquire the target.
- The shot goes wherever the reticle is at trigger break. The solver uses the actual aim angle, not a centered aim.

Acceptance: free aiming feels at least as free and alive as Ballastic, which lets the player look around through the scope.

This comes before any other new feature, together with the visual gaps.

## Visual gaps versus Ballastic

Ballastic reference frames used for comparison: scope view `081.webp` and bench/table view `079.webp`. Those files were in the agent upload assets, not in this repo. A finished side-by-side image was never produced. Do not tell the owner the range beats Ballastic.

Last useful Texas 100 m scope capture in this workspace showed: blue sky, green lawn, instanced grass, a grid target on a wooden stand, trees at the left and right of the glass, and low hills on the horizon. That is better than the earlier beige trench, and it is still short of Ballastic's outdoor read.

Concrete gaps and fix plans:

1. **Terrain.** The corridor is open, but the ground still reads as a smooth green sheet with gentle rolls. Ballastic shows a dirt path, uneven grass, and a clearer backstop. Fix: keep the firing lane clear inside the 7× cone; add visible but low rolls the glass can see; make the berm a distinct grassy bank behind the paper without raising trench walls; keep distant hills outside the magnified cone so they do not close in as pale slopes. Acceptance: at Texas 100 m and 7×, the glass shows uneven ground and a backstop, and no pale side walls.

2. **Foliage.** Grass cards read as sparse weeds. Horizon trees are thin and few. Some plants arrive seconds after the first frame. Fix: denser near grass that still leaves the paper clear; a readable treeline inside the glass; do not plant trunks on the paper. Acceptance: a capture taken after assets finish loading shows grass and trees without covering the target.

3. **Outdoor landscape inside the scope.** The target now sits in a field, not a beige void. The berm is still easy to miss, and the far band is flat. Fix: raise the grassy backstop until it reads behind the stand, keep its top from covering the paper, and put a treeline on the horizon inside the glass. Acceptance: a scope screenshot shows sky, trees, grass, target, and backstop together.

4. **Bench rifle.** The Saint, procedural Whiskey3, bipod, and S44 can appear on the bench. The last verified framing left the rifle small, with sandbags in front of the bipod. A closer camera and moved sandbags are in the code and were not verified. Fix: recapture lane view after the carbine and plants have loaded; frame stock, scope, bipod feet, and suppressor in one desktop screenshot; if any piece is hidden, move the camera or the bags, not the ballistics. Acceptance: one bench screenshot where all four are identifiable without cropping.

5. **Compact distance selector.** DONE in the HUD: readout, dropdown, and snap slider. Acceptance already met on the Texas sandbox: `100 m`, a select, and a range input. Do not bring back one button per distance.

6. **Collapsible lesson card.** DONE for the sandbox card: fold control, collapsed state hides the lesson, no inner scrollbar in the checked desktop layout. Acceptance: collapsed card does not cover the scope; expanded card has no inner scrollbar on desktop. Recheck phone width before calling the phone layout done.

Also unfinished visually: club range was not recaptured after the Texas work; shadows and haze are light; the wide view around the scope still shows a simple fence and flat pasture.

## Known bugs and traps

- Software WebGL in this environment crashes under readback. A white canvas is a dead GPU process, not a game state.
- Range media is gitignored. Cloning the repo without copying `public/__cursor/assets` yields a range with missing models and textures. The old URLs under `/range/models` now fall through to `index.html`.
- HDRI, grass, and trees load after the first frames. A screenshot taken too early shows bare ground and missing trees.
- The lane button's accessible click was unreliable under automation. The `V` key toggles the same view.
- `scopeFovDeg` is not always the raw Whiskey3 FOV. Paper size can widen or cap the glass.
- First publish is waiting on the owner. Until they confirm, there is no live link.
- `docs/ux-requirements.md` and `ROADMAP.md` overstate visual completion. Photographic range plates are not done.
- Approximate gear numbers can be mistaken for published specs. Keep the source notes.
- `src/main.ts` is a single large UI file. A careless edit can break lessons, sandbox, and gear together.
- Service worker registration is skipped on localhost. Offline behaviour on a published host was not retested here.

## Next steps, in order

Do not add other features until free aiming and the range visuals clear Ballastic. The owner said that directly. Free aiming and the visual gaps come together, before any other new feature.

1. **Free aiming.** Acceptance: pointer-lock mouse and gamepad stick pan the scope over the 3D landscape; sway moves the reticle continuously and is reduced by bipod, bag, position, and breath hold; sensitivity is faster at 2× and slower at 7×; bipod pan and cant stay within the MAG933 limits; recoil kicks the view and the player must re-acquire; the shot uses the reticle angle at trigger break. The feel is at least as free and alive as Ballastic.
2. **Restore and confirm assets.** Acceptance: `public/__cursor/assets/range/models/carbine.glb` and `hdri/texas_2k.hdr` load with HTTP 200 from the dev server, and the Texas sandbox draws the carbine and sky.
3. **Finish the scope landscape.** Acceptance: Texas 100 m, 7×, desktop screenshot after assets load, showing lawn, rolls, grass, trees, backstop, target, and sky, with no trench walls and no beige void.
4. **Finish the bench rifle.** Acceptance: lane-view screenshot with Saint, Whiskey3, MAG933 bipod, and S44 all readable on the bench.
5. **Side-by-side against Ballastic.** Acceptance: two comparison images, scope versus `081.webp` and bench versus `079.webp`, at similar framing. Stop only if Zero Book is clearly the stronger range picture. If it is not, keep iterating on terrain, foliage, and framing only.
6. **Recheck the compact distance picker and collapsible lesson card** on desktop and a phone width. Acceptance: no 13-button distance grid, no inner lesson scrollbar, coach card not covering the glass.
7. **Commit and push after each visual or aiming improvement** if the owner wants the live app updated, and republish only after the app is actually live and the owner wants that update.
8. Only after free aiming and the visual bar: replay the academy, Hocamın sıfırı, audio by ear, and the phone layout. Then the untouched roadmap items.

## Asset sources and licences

See `CREDITS.md`.

- Poly Haven CC0: ground, dirt, gravel, plank, sky HDRIs, grass clumps, shrubs, rocks, horizon trees, hessian.
- ambientCG CC0 Grass004: Texas lawn maps (`grass_lawn_*`).
- tevy.dev CC0 assault rifle, full-detail LOD0: bench carbine. Scope, suppressor, and bipod meshes are original to this trainer.
- Audio: original procedural Web Audio. No third-party recordings.
- Fonts actually imported: Barlow Condensed, Source Sans 3, Caveat, via Fontsource. `@fontsource/fraunces` is in `package.json` and is not imported.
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
- No living targets, no gore, no realistic people. Hunting and qualification, when they exist, stay training targets.
- This private build may use the owner's real brand names. Say so before any public US launch.

## What the next session should open first

1. This file.
2. `CREDITS.md` and `cursor-app.json`, so the assets folder is not "cleaned up" back into git.
3. `src/render/rangeEnv.ts` and `src/render/range3d.ts` for the visual work.
4. A fresh Texas sandbox capture after assets load, then the lane view.

The owner wants to play. The trainer runs, the solver tests pass, and the outdoor scope view is underway. The range does not yet beat Ballastic, the closer bench framing is unverified, and the private publish still needs the owner's confirmation.
