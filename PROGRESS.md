# Progress

done = built and checked · part = something is missing, named in the note · open = not started · needs owner = needs an account, a purchase or a real person

Order of work: Mac app (M) → additions (V, G, F, P) → 60 fixes → 50 MVP tasks → backlog 1–1546.

## Mac app

| Task | State | Note |
|---|---|---|
| M1 | done | arm64 and universal. CI builds the universal .dmg, mounts it and starts the app. |
| M2 | part, needs owner | .dmg done, and one page for opening it without a certificate: `docs/MAC-ACILIS.md`. Signing and notarizing need an Apple Developer account. |
| M3 | not done on purpose | WebGPU is not ported, see DECISIONS.md. The app draws through Metal by way of ANGLE (WebGL2); graphics card and backend are logged. |
| M4 | done | 30/60/120/unlimited and V-Sync. 120 Hz not seen on a real screen yet. |
| M5 | done | 3D at 0.75 of Retina, UI and reticle at full. |
| M6 | done | The CI check fails on any remote request. |
| M7 | done | Shaders are built behind the loading screen. Range ready after 18.2 s on the first start, 5.1 s on the second (CI Mac). |
| M8 | done | Presets and first-start test. Targets not measured on a real MacBook. |
| M9 | done | Battery life not measured. |
| M10 | done | |
| M11 | done | The key is the trigger option: Space, or any other key chosen in the settings. Force-click is not reported by Chromium. |
| M12 | done | One Esc frees the mouse and pauses. |
| M13 | done | Not tried with a real gamepad. |
| M14 | done | Cloud save comes with accounts (MVP 26). |
| M15 | part, needs owner | In the app, but off until releases are signed. macOS only updates signed apps. Fetching a release has not been tried, not even from a stand-in. |
| M16 | done | |
| M17 | done | |
| M18 | part | Title after 3.3 s, then 1.4 s; app about 310 MB. Models are Meshopt + KTX2. Open: the ground. `ZB_PACK=1 npm run build:mac` packs 12 of its 15 pictures as KTX2 (21 MB of files become about 25 MB), but the picture and the speed have not been compared, so it is off. |
| M19 | done | HRTF. Suppressed 25 dB below bare, from generic published ranges; the S44 has no published figure. |
| M20 | done | |
| M21 | done | `ZB_STORE=steam` or `mas`. Uploading needs store accounts. |
| M22 | done | |
| M23 | done | `docs/port`: vectors, data and plan. |

Drawing cost of one picture, 900×600, scoped (`node e2e/perf.cjs <preset>`):

| Preset | Before | Now |
|---|---|---|
| High | about 3,100 calls, 6.0 M triangles | 312 calls, 2.5 M |
| Medium | not measured | 287 calls, 1.8 M |
| Low | not measured | 171 calls, 1.0 M |

CI Mac (Apple Silicon, virtual, 60 Hz): 79.9 ms a picture before, 11.0 ms now; 60 pictures a second on High.

## Additions

| Task | State | Note |
|---|---|---|
| V1 | done | 4 × 4 km: hills, river, woods, farm, ruins. |
| V2 | done | 42 targets, 100–3,002 m, −6.6° to +2.8°. |
| V3 | done | Nine targets in the wood; trees take up to two thirds of the wind near the ground. |
| V4 | done | Hut (bench), ridge (prone), rock (rest), tall grass (kneeling). |
| V5 | done | Drawn on the page, faded out by power. |
| V6 | done | Filled, outline or off, with brightness. Off by default when the coach is off; competitions do not exist yet. |
| V7 | done | Swing, ring with the real delay, dust where the bullet meets the ground. Sound not listened to. |
| V8 | done | Range and spread are plausible values, not those of one product. |
| V9 | done | .223 up to 660 m. The computer and the range card show where the load turns transonic and subsonic. |
| V10 | done | Slope added to the solver; the rest was there. |
| V11 | done | Clear, fog, light rain; morning, noon, evening. |
| V12 | done | Birds and deer, kept away from every line of fire. |
| V13 | part | 197 draw calls and 1.1 M triangles on Medium, less than a lane. 60 fps on an M1 not measured. |
| V14 | done | Free camera and paper map. |

| G1 | done | 60 rifles. The .22, bolt, precision, magnum and Zbroyar rows are in; Zbroyar Z-15 is left out for want of figures. Rows with an unconfirmed figure say so. |
| G2 | done | All ten loads, plus the ones that were there. Supersonic and transonic distance on each. |
| G3 | done | 37 scopes. 19 reticles drawn from the makers' sheets; SIG and part of Vector publish none, so those use the numbered cross. |
| G4 | part | 14 suppressors. Weight, kick and level follow the can. No maker publishes impact shift or first-round pop, so the shift stays marked approximate and the pop is not simulated. New sounds not listened to. |
| G5 | done | Filters, fit checks, facts with source links, side by side table. A price is known for 24 parts only. |

The 3D rifle on the bench and on the gear page is always the Saint-style carbine, whatever rifle is chosen.

### 0.7 Feature pack and pistols

| Task | State | Note |
|---|---|---|
| F2 | done | Stage "Hocamın sıfırı": cap reads 0, dust above or below the paper, count from the stop, name the fault, three shots to prove it. |
| F5 | done | PRS barricade, big and small, four distances; F-Class 600 and 1000 yd (MR-1FC, LR-FC rings); benchrest five groups of five; rimfire PRS. Each card says what is from a rule book and what is ours. No official F-Class time limit found, so 20 minutes is ours. |
| F7 | done | Editor for targets, distances, ground, hour, weather, wind and rules. Shared as a link, or as a code from the app. The rating travels with the link because there is no server. |
| F6 | done | Barrel heat moves the hits and shimmers in the glass, fouling opens groups, each round has its own speed (SD, ES on the group card), cold bore, cleaning exercise with the rod. All barrel figures are approximate: no maker publishes them. |
| F8 | done, not listened to | Same shot through bare ears, passive and electronic muffs; roof and open-field echo; echo from the target bank; impacts arrive late with distance; other shooters. |
| F12 | done | PDF certificate after every lesson, report file for the instructor, club table with CSV. No server: files change hands. |
| F1 | done | Photo of a paper target: four marks on a ring or the corners undo the angle, holes found, taps add or remove, clicks for the player's scope, log beside the simulator. On the owner's own photo 15 of about 21 holes are found with no false one; the rest are tapped in. |
| P1 | done | 25 pistols with barrel, weight, pull, sight radius and capacity, each with a source. Figures without a maker page are marked; figures not found anywhere stay empty and are shown as missing. |
| P2 | done | Federal American Eagle 9×19 115/124/147, .45 230, .40 180, 10 mm 180; S&B 9×18; CCI .22. No .40 pistol is in the list, so that load is kept for one. |
| P3 | done | Irons, RMR, SRO, 507C, 509T, ACRO with real dot sizes, small edge parallax, co-witness. |
| P4 | done | Grip, alignment, trigger with slack and wall, anticipation, recoil by load and weight, diagnosis mirrored for the left hand. |
| P5 | done | Draw plays after the signal; the trigger does not work until the sights are up. |
| P6 | done | 3 to 50 m, bullseye, two Steel Challenge courses, a stage with movement, Bill Drill, El Presidente. |
| P7 | done | Dry fire, dummy rounds, random start signal, par times, splits. |
| P8 | done | Ten lessons, each with a goal checked on the range; every shot and group explained. |

| F4 | done | Night with moon phases (from the date or chosen), stars, a lamp by its published candela, one digital and four thermal devices with sensor rows, refresh rate and detection range. Pixels on target decide what can be told apart. Refresh rate of two devices and four ranges are unverified and say so. |

| F3 | done | Hunting on the open valley in first person: hoof prints, scent, sight and hearing, three animals with bones and organs, blood by wound type, bedding and pushing. No law rules and with blood, as the owner asked. Reach and wound distances are approximate. |
| UE | started | `npm run export:unreal`: 20 data tables, row structs, height map and a C++ solver that matches ours within 0.005 cm. The plugin has not been compiled in Unreal yet. See docs/UNREAL.md. |

| F9 | done | One video slot per lesson, filled by the instructor from a file. A weekly event with the same course and wind for all, live to invited guests, recorded, and played back through the shooter's own aim with speed, seek and notes. No videos are supplied: they need a real instructor. |
| F10 | done | Two games on one range over a direct line with invitation codes, no server. The shooter's wind card is hidden, the spotter calls MOA corrections. Tested between two windows on one machine, not yet between two homes. |

Open: F11 (live weather), left out for now.

## 60 fixes, the last part

| Items | State | Note |
|---|---|---|
| 41 | done | Four pointers on the first visit, each beside its control and clear of the target; Enter skips. |
| 42 | done | Steel swings and rings, and answers late with distance. Paper stays the default everywhere, as the owner's later rule says; steel is a choice per lane and in the stages. |
| 43 | done | Notepad drawings: MOA, clicks, drop, drift, wind clock, cant. |
| 44, 45 | done | Shooter with muffs and glasses, breath and recoil in the body; neighbours fire with their sound. |
| 46–49 | done | Brass, magazines, box, bag, tripod; moving grass and trees; haze; shadows, occlusion, tone mapping, slight bloom. |
| 50 | done | Flash without a can, slow small puff with one, from the real muzzle; heat shimmer. |
| 51 | done | Black edge when the eye is off centre, thin colour edge on cheaper glass. |
| 52 | done | Мішень №4 V on every stand, holes on the paper. |
| 54, 55 | done, not listened to | Recorded shots and ambience. Levels measured in the files, never heard on speakers by us. |

## Shot feel (the owner's file of 1 January 2027)

| Stage | State | Note |
|---|---|---|
| 1 Shot in two halves | done | `breakShot` settles the result and sends the bullet off, `landShot` shows it. No timer: `src/game/shotClock.ts` runs on the game's clock, stops in the pause menu and forgets the bullet when the lane or the group changes. |
| 2 Bullet to be seen | done | Glowing dot with a tail in the 3D scene, label with the true distance and time, arrow at the rim, "x times slowed". Near lanes and lessons play over 0.9 s, courses and far lanes in real time. Narrow windows: no panel over the picture. |
| 3 Feel of the shot | done | Recoil 15 MOA and back in under half a second when slowed, eye shadow, button ring, phone vibration. Flash, smoke, brass and three sound layers were there already. |
| 4 Impact | done | Hole only on landing, four shapes, sheet shivers, ring for 1.5 s, holes of an old turret setting faint. Impact sound starts at the landing and comes back at the speed of sound. Swinging steel, sparks and dust were there. |
| 5 Card | done | Opens after 0.25 s, closes after 6 s, can be pinned, numbers the holes, one sentence about the group, a shot can be called a flyer, three levels of detail. |
| 6 Side view | done | Near and far zero marked, the stretch of the height written. In "Mermiyi izle". |
| 7 Polish | part | F4 panel for every number, tracer colour. The frame rate on a phone and the sounds have not been judged on real devices. |

## Twenty cards (the owner's pictures of 2 January 2027)

Check: `e2e/feel.cjs`.

| Card | State | Note |
|---|---|---|
| 1 Light first | done | One sun where the photo has it, 6.3° high in the evening, which is now the first hour. The other lamps outdoors are gone; the tunnel keeps its own. |
| 2 Eyes | done | Three rounds against a photo from Poly Haven (CC0). The three largest differences of each round are in DECISIONS.md. |
| 3 Shadow that touches | done | Contact shadow 0.5 m, at most 70 %, now on Medium too. Cascades start with 10 m. |
| 4 Uneven shine | done | Every surface has uneven roughness. In rain puddles fill, roughness 0.05, and mirror the scene. None on dry days. |
| 5 Far fades | done | Fog by height in the colour of the horizon, warmer toward the sun, nothing in the first 20 m (`src/render/air.ts`). |
| 6 Whites | done | AgX by default, ACES in the settings. |
| 7 Three colours | done | Earth, green, sky. Strong colours are capped, except wind cloth and the red flag. Strong orange and red fell from 13.2 % to 0.2 % of the evening picture. |
| 8 Glow | done | Threshold above 1. Off costs nothing. Neither picture can be told from the other at a glance. |
| 9 Repeats | done | Two scales and wide blotches; plants turn, and differ in size and tint. |
| 10 Real size | done | 1.80 m box in the drawing for developers. Cars 4.65 to 5.30 m, people 1.6 to 1.9 m. Clubhouse was wrong: storey 2.5 → 3 m, door 2.05 → 2.10 m. |
| 11 Camera gives speed | done, adapted | The free camera: 50° at rest, 75° at full speed, 0.4 s, lower and further back. Pegs every 10 m. The view along the rifle does not change. |
| 12 Stop at the hit | done | 2, 4 or 6 frames by weight; target trembles 2 px; sound and particles go on. Misses do not stop. |
| 13 Shake squared | done | 0.3 for a shot, 0.8 for a large blast, one per second back to rest, Perlin noise. Switch in the settings; off with less movement. |
| 14 Three steps | part | Fresh sheets, reloading hands and windows. Character animation waits for the owner. |
| 15 Blast in parts | done | Flash, ball of fire, ring on the ground, sparks, smoke, and light on the surroundings. Without a suppressor only. |
| 16 Four layers | done, adapted | Click, body, bass, tail; pitch and level vary. The owner's rifle has one free recording, so that one is varied and not replaced. |
| 17 Sound has a place | done | HRTF, duller with distance, 800 Hz behind a wall within 0.2 s. Sounds of the menu stay flat. |
| 18 Readings into the scene | done | Wind and rounds stay. The others show for 2 s when they change, or with the free mouse. A setting brings all back. |
| 19 Forgiving keys | done, adapted | There is no jump. A press up to 0.1 s too early counts, and the held breath outlives a slip of 0.1 s. Ballistics unchanged. |
| 20 Even frames | part | p95 and p99 in the speed test, the dearest parts with their time, resolution follows the slow frames. 16.6 ms has not been measured on a real graphics card. |

## 50 MVP tasks

| Task | State | Note |
|---|---|---|
| 1 | done to 457 m | docs/ACCURACY.md: ten Federal loads, 0.3 cm at most at 274 m. No published table to 600 m was found for them. |
| 2–6 | done | Rifle profile, zeroing with click maths, lost turn, wind school with test, group analysis. |
| 7 | done | One printable page, 25–800 m, own rifle and air. |
| 8 | done | 25–2000 m on the lanes, 3000 m in the valley. |
| 9 | done | Six positions with their own sway. |
| 10 | part | Three maps, four hours, winter air. The ground does not turn white. |
| 11 | done | The first start opens on the bench. Loading time on a real MacBook not measured. |
| 12, 13 | done | Three-shot check; pointers on the real range. |
| 14 | done, no pad tried | Remappable keys and mouse, gamepad with rumble. |
| 15–17 | done | Recoil, breath, new group in one key, glossary. |
| 18, 20–22 | done | Daily course, trends, twelve achievements, four career steps. |
| 19, 26, 27, 30, 31, 40, 41, 42 | built, not online | server/. Needs a host, a mail service and the owner's go. Google and Apple sign-in not built. Aim is not re-simulated on the server. |
| 23 | done | Slow replay with path and wind; recordings as files; the replay saves as a video. Sending it to a site is left to the player. |
| 24 | done | Paper photo log beside the simulator. |
| 25 | open | Needs the mail service. |
| 28 | built, not online | Rooms where everybody shoots at once or in turns (Phase 15), beside the two-player line. Needs a host. |
| 29 | done | Coach line with notes and recordings. |
| 32, 37 | test only | Prices are a draft, sales are pretend, nothing is locked. |
| 33, 35 | part | docs/PARTNERS.md. No brand has been contacted. |
| 34 | built, not online | Seats, classes, reports, certificates. Needs a host. |
| 36 | part | Every part links to its maker. Affiliate programmes need the owner's accounts. |
| 38 | part | Mac app done. Steam needs a Steamworks account. |
| 39 | part | The web version installs on a phone; no separate companion app. |
| 43 | part | Tests, web, API and Mac app on every push. Nothing is deployed. |
| 44 | done as a system | Ukrainian, Polish, German, Spanish cover the main words only, and no native speaker has read them. |
| 45 | draft | docs/legal/. Needs a lawyer. |
| 46 | done | Large text, colour-safe palette, written sounds, left-handed layout. |
| 47, 49 | open | Need real instructors and testers. The feedback form is ready. |
| 48 | part | landing/index.html. No trailer: it has to be filmed on a real Mac. |
| 50 | part | Written and handed to the owner, not kept in this public repository. KPI figures do not exist before there are players. |

## 1546-task backlog

Read in full. Phases 0, 1, 2 and 3 are being marked number by number. The later phases hold much that already exists in the game, but nobody has checked them against their own wording yet, so they are not marked.

### Phase 0

| Tasks | State | Note |
|---|---|---|
| 8, 61, 64, 68, 69, 73, 76, 77, 81, 84–86, 88, 89 | already there, not rechecked against the wording | Covered by earlier work and its tests; the exact numbers in the tasks were not measured again. |
| 23, 25, 26, 30–32, 34–38, 43, 51–56 | done | New title screen over the live range: own rifle on the bench, wordmark, menu, quick start, guest summary, language, mute, news. `e2e/title.cjs` checks five desktop sizes, two phone widths, the keyboard and the way back. First launch opens the bench itself instead of the Academy. |
| 28, 29 | done, not measured | 26 second loop, one degree of mouse parallax, both off with reduced motion. |
| 33 | done | Continue returns to the last lesson, stage or range with distance, turrets and the unfinished group (`e2e/resume.cjs`). |
| 39, 40 | done | Today's course with the best score. Together needs no server, and the menu says so. |
| 41, 42 | open | No music. A track has to be chosen by ear. |
| 44 | open | No menu sounds. |
| 57 | done | Without WebGL the menu stands in front of a still picture of the range (`e2e/demo.cjs`). |
| 60 | open | No side-by-side with Ballastic was made. |
| 74, 75 | done | An unreadable save is set aside and told; a full disk is told with a way to save a file. The full-disk case has no browser test. |
| 79, 92 | done | Unknown addresses open the title. A page that breaks offers reload and main menu; the last has no browser test. |
| 90 | done | The picture comes back after a lost graphics context and the group stays (`e2e/phase0.cjs`). The browser and three.js do the work. |
| 1–3, 5, 7 | done | Assets are checked by sha256; the KTX2 and Meshopt decoders come from our own files. |
| 14–18, 21, 22 | already there, checked | `e2e/bugs.cjs`, `hud.cjs`, `cold.cjs`. |
| 19 | done, measured | Club range, software drawing: Low 172 draw calls and 1.02 M triangles, High 312 and 2.51 M (Texas). |
| 45, 46 | done | Percentage never falls; the stage is named in both languages (`e2e/loading.cjs`). Counted in files, not bytes. |
| 47, 91 | done | A file that never comes is told once, with Load again and Go on without. |
| 62, 63, 66, 70, 72, 78, 80 | done | `e2e/phase0.cjs`. |
| 6, 82, 94 | done | No request leaves for another host during a session; layout is checked at several sizes. |
| 4, 9–13, 20, 24, 27, 41, 42, 44, 48–50, 57–59, 65, 67, 71, 83, 87, 93 | see the third worker's table at the end | |

### Phase 1

| Tasks | State | Note |
|---|---|---|
| 97–102, 107, 112, 118, 122, 123, 128, 143, 147, 164, 169 | already there | Presets, own detection, dynamic resolution, frame limits, KTX2 and Meshopt files, shaders built while loading, F3 panel. Limits differ from the wording in places. |
| 132 | part | The zero angle, the costly part, is kept for the last 500 rifles, loads and airs. |
| 140 | done, measured | Was a real leak: about 95 geometries and 78 textures stayed after every pair of map changes. Now level over three rounds (`e2e/loading.cjs memory`). |
| 141 | done | Same clean-up when people and props are rebuilt. |
| 151, 152 | already there | `npm run assets` checks sha256 and fails on a wrong file. |
| 154 | done | Real files and stages, no fake timer. |
| 156 | done, measured | First code and styles: 476 KB gzipped. |
| 157, 165 | done | `scripts/bundle-size.mjs`, run in CI, fails above 110 % of the record. |
| 168, 183 | not done on purpose | WebGPU was decided against, see DECISIONS.md. |
| 130, 131 | not done on purpose | One path takes 0.36 ms (median of 3000 on this machine). A worker would add delay, not remove it. |
| 95, 96, 167, 171 | needs a real Mac | Frame rates from software drawing would say nothing. |
| the rest | see the table at the end | |

### Phase 2

| Tasks | State | Note |
|---|---|---|
| 184, 188, 193–197, 199, 202, 204, 208–212, 227, 235, 238, 252 | done | `src/ballistics/checks.test.ts`. |
| 185–187, 189–191, 206, 215, 219, 221, 228–230, 232–234 | already there | `solver.test.ts`, `air.test.ts`, `barrel.test.ts`, lessons. |
| 213, 214, 216 | done | Left-hand twist drifts left. Crosswind lift is an option in the air panel, off by default, Litz's published fit. |
| 217 | done, was a bug | A leaned rifle was turned about the hit, so a dialled 300 m shot did not move at all, and the side was wrong. The bore now leans and gravity does not. C++ for Unreal has the same change. |
| 222 | done | "Do your hits disagree?" in the ballistic computer. Moves the velocity by 8 % at most and refuses the rest. |
| 223 | done | "BC from two distances" in the ballistic computer; the result stays with the load until another is chosen (`src/loadDesk.ts`). |
| 244 | done | 25 m rows to 300 m, then every 100 m; 50 m, 100 m and the distances of the range can be picked. |
| 242, 243 | done | Less than half a click left: "leave the turrets". Before the third shot the clicks are marked as not final, after it they follow the centre of the group. A cross that was off the target gets no clicks at all. |
| 245 | done | Distance, drop, clicks, time; with the long columns also MOA (or MRAD), drift, speed and energy. |
| 256 | done | Two loads of the same calibre side by side: drop and drift, two charts and a table (`e2e/instruments.cjs`). |
| 236, 237 | done | Transonic distance, and how far a centre hold works on a 20 cm target. |
| 250, 251 | done | `docs/ACCURACY.md`, worst gap at 274 m 0.3 cm. |
| 253 | done, measured | Median 0.36 ms over 3000 paths, without a worker. |
| 254, 255 | done | `__zbShot()` in the console gives solver version, seed, every input and the path. |
| 200, 201 | done | JBM's files against the tables of py-ballisticcalc 3.1.1, a separate project: all 79 and 84 points are equal. |
| 248 | part | Thirteen real loads (`docs/ACCURACY.md`). .22 LR, 6 mm Creedmoor and .50 BMG were added from the makers' pages. No published 5.56 NATO table was found. |
| 249 | done | Source, date, air, sight height and zero stand beside each load in `src/ballistics/published.test.ts`. |
| 192, 198, 203, 205, 207, 218, 220, 224–226, 231, 239–241, 246, 247 | see the table at the end | |

### Phase 3

| Tasks | State | Note |
|---|---|---|
| 283 | done | The power glides to its new value in about a tenth of a second; at once with reduced motion. |
| 298, 301, 322, 324 | done | T and Y open a panel for clicks, MOA or MRAD, with the rounding and where the next hit should land. The old box was a browser prompt, which never opened in the Mac app. |
| 292 | done | The turret stops, thuds and says so. |
| 303 | done | Z turns both turrets back to zero. |
| 309 | done | Every rifle, scope, mount, load and suppressor keeps its own zero. Swapping a part used to wipe it. |
| 318, 320 | done | Colour, outline and strength of the numbered cross in the settings. |
| 325 | done | Each scope keeps its last power. |
| the rest | see the table at the end | |

### Phase 4

| Tasks | State | Note |
|---|---|---|
| 332, 338, 339, 342, 343, 345–347 | done, measured | `src/game/feel.test.ts`: order of positions, breaths and beats a minute, the still pause, no jumps, speed by power. |
| 377, 384 | done | X held halves the turn. Both axes can be inverted for mouse and stick (`e2e/aim.cjs`). |
| 333, 334, 340, 350, 351, 371, 374–376, 378 | see the table at the end | |
| 379, 380, 396, 397 | done | The path of the reticle over the last second, on the hit card, with what it shows: flinch, snatch, breath, empty lungs, wander or clean (`src/game/trace.ts`). |
| 341 | differs | A held breath stays steady for 6 to 7 seconds, not 8 to 10. |
| the rest | see the table at the end | |

### Phase 5

| Tasks | State | Note |
|---|---|---|
| 400, 401, 403, 405, 406, 408, 415–419, 421, 422, 425, 428, 432, 433, 439–441, 452–454, 462, 466 | see the table at the end | Hit card, tracer, replay, paper, photo import. |
| 426, 427, 448, 450, 451 | done | Mean radius and deviation on the group card, a 1600 × 1200 picture, and every finished group in the logbook with a note that can be changed or removed (`e2e/groups.cjs`). |
| 442, 444 | done | The slow bullet can be stopped, scrubbed and set to 1×, 0.25×, 0.1× or 0.025×. |
| 436, 437 | see the table at the end | `src/game/analysis.ts`. |
| the rest | see the table at the end | |

### Phase 6

| Tasks | State | Note |
|---|---|---|
| 493–547, the wind school | on hold | Work on it was stopped by the assistant's safety check on 2026-12-31 and is not being retried. The ten written lessons and the ten-question test stay as they were. |
| the rest | not marked yet | |

### Phase 7

| Tasks | State | Note |
|---|---|---|
| 587, 599 | done | Volume for everything, own rifle, other shooters, hits, surroundings, hands on the gear. No music and no interface sounds yet, so no sliders for them. |
| 588 | done, was a bug | Ten shots on top of each other peaked at 1.20 and clipped. Now 0.98, measured from the real mix (`e2e/sound.cjs`). |
| 557 | bug fixed | The .308 played its bolt instead of its shot: the recording was cut at the wrong place. |
| 613 | done | Left, middle, right and a bare and suppressed shot in the settings. |
| 614, 615 | done, measured | Night listening. The suppressed shot stays 12 dB below the bare one (19 dB normally). |
| 580, 591, 595, 600 | already there, not rechecked against the wording | |
| 549, 601, 616, 617 | done | A test wants every file in the asset list and named in `CREDITS.md`. `e2e/sound.cjs` measures every take: silence, full scale, 20 ms to the attack. |
| 553–555, 559, 561, 562, 577, 581–585, 586, 589, 593 | already there | Levels are written in `src/game/audio.ts`; delays use flight time and the speed of sound of the day's air; sounds stand round the head; three kinds of ears. |
| 564, 605 | done | The ring goes lower with the width of the plate, and the chains answer. One recording of steel, so pitch and not a second take. |
| 568 | done | Recorded detent. The end of the turret has no sound of its own. |
| 574, 608, 609 | done | Rain bed; steps in snow; no birds and a third of the echo in snow. |
| 590 | done | Pitch within 3%. |
| 592 | done | Beds are laid over their own start for 0.6 s, seams measured. |
| 594 | done | The mix rests while the window is hidden. |
| 597, 598, 603, 604 | done | End of a lesson, quiet button, clothes, rifle on the bench. "Menü" has its own slider. |
| 551, 552, 557, 563, 566, 567, 570, 572, 573, 579, 606, 607, 610, 611 | needs recordings | No CC0 recording could be found from here that can be judged without listening. freesound.org asks automated visitors to stay away, so it was not searched. |
| 596 | not done on purpose | The title has the range itself for a sound. |
| 602 | done | A minute of the range with twelve shots is rendered and measured: peaks, holes, clicks. `e2e/sound.cjs`. |
| 548, 556 | done | `fairWind.test.ts`; a button under the suppressor plays a bare and a suppressed shot through the same mix. |
| 550, 558, 560, 565, 575, 576, 578 | already there | Every shot is a recording in layers, started at trigger break on the audio clock; bolt, brass and magazine are recorded; ambience differs by range (`src/data/ambience.ts`); five calibres at uneven gaps; quiet talk. The start was not measured to one audio block. |
| 569, 571 | needs recordings | The power ring and the dry click borrow a recorded click of another part. |
| 612 | not done | No range has a building between a sound and the shooter, so a rule would have nothing to act on. |

### Phase 8

| Tasks | State | Note |
|---|---|---|
| 619 | there already | ACES in all five places that draw: range, title, gear preview, room and scale view. |
| 621 | there already | The sun is found in each sky photo and the sky is turned until it stands where the lamp is (`range3d.ts`). |
| 633 | there already | Haze starts 280 m behind the chosen distance. |
| 620 | done | Brightness, one stop either way. |
| 672, 688 | done | P saves the view without panels, with the live tone mapping. |
| 671 | done | "Serbest kamera" in the pause menu: walk, look, zoom, P takes the picture. The rifle waits (`e2e/weather.cjs`). |
| 666, 667, 668, 679 | done | Weather on every map: clear, overcast, fog, rain, snow. Rain darkens and shines what lies open, snow lies on what faces the sky and stays off the covered line. Temperature and humidity of the solver follow. |
| 632 | part | Closed cloud drifts with the wind (`src/render/clouds.ts`). A clear sky is a photo and stands still. |
| 660, 111 | done | Brass flies out, bounces on the bench or the ground and rolls to rest; 20 cases on Low, 100 above. |
| 622, 625–627, 629–631, 634, 636, 643, 644, 656, 658, 659, 663 | already there, not rechecked against the wording | Four hours of the day, contact shade, glow, grade, air colour, mixed ground, wind in the plants, muzzle flash and smoke, barrel heat, staples and cardboard. |
| 677 | already there | `HANDOFF.md`, "What a browser build does not do". |
| 618 | not done on purpose | WebGPU, see `DECISIONS.md`. |
| 624 | already there | Two to four shadow slices, `src/render/shadows.ts`. |
| 637, 638 | already there | Worn lanes and the gravel pad, `rangeEnv.ts`. |
| 664 | done | Above 2.5 m/s light runs over the sheet between its staples. The sheet itself stays, so a hole is where it was shot. |
| 665, 682 | done | Plate chipped and rust-streaked; chains hang from eyes under the bar and hold the plate by two bolts. |
| 669 | done | On a clear morning mist lies on the river in the valley, thickest at the water and gone some ten metres above it. Never above 62%. |
| 675, 678 | done | Nine fixed scenes kept as 24 x 15 mean colours in `e2e/scenes.json`; `node e2e/scenes.cjs` compares, `--update` keeps new ones. |
| 689 | done | Dusk scenes of the three ranges looked at: the target reads clearly in each. |
| 676 | not done | There are no pictures of Ballastic here that may be used, so there is no comparison and no claim. |
| 635, 639, 662, 673, 674, 680, 681, 683 | done | Bench tops are boards of two tones with joints, screws and angle irons. Stones, twigs and dry leaves lie in clumps by the line and round the stands (`src/render/litter.ts`). The lanes were stretched four to one and took no shadow: both fixed, every stand throws one. The sheet darkens the cardboard at its edge. Looked at close up on the club range. |
| 657, 686, 687 | already there | A shot lights nothing but itself; three.js widens roughness by the bend of the surface; the glass is clean. |
| 684 | done | Every light in the tunnel has the colour of the lamps (`LAMP_LIGHT`). |
| 685 | done | Dust under the lamps on High and Ultra. |
| 648–650, 654 | waits | A Saint of its own, moving bolt and magazine: with the Unreal models and the animation talk. |
| the rest | not marked yet | |

### Phase 9

| Tasks | State | Note |
|---|---|---|
| 691, 720 | done | `src/data/maps.ts` holds distances, light, air, wind and heading; `src/data/lands.ts` holds ground, plants, stones and hills as plain data for any engine. |
| 692, 730, 754, 756 | done | `src/data/lands.test.ts` walks the line of sight from bench and mat to every target of every map; `e2e/maps.cjs` does it again on the loaded range and fires. |
| 693 | done | Eleven ranges open. Only the owner's own is hidden, it waits for his photographs. |
| 695 | done | Roof, posts, boarded panels between the lanes and a half wall behind the line, all one draw call. Seen from the line, the car park, the side and through the scope; they stay clear of the lane. |
| 696, 697, 699, 700, 702, 704, 706, 707, 741 | already there | Checked by `e2e/club.cjs` and `e2e/maps.cjs`. |
| 708 | done | Wyoming high plains, 100–1200 m at 1850 m, 6 m/s. |
| 709, 746 | done | Arizona, 100–800 m: saguaro, prickly pear, barrel cactus, agave, bleached stone; mirage opens groups 1.6 times as much as on grass at noon. No dry creek bed. |
| 710, 745 | done | Appalachian clearing in October, 50–300 m. At 2 °C and below the trees stand bare and the ferns are gone. |
| 711 | done as the valley | Uphill and downhill targets with real slopes are in the open valley. |
| 712 | done | Carpathian meadow with Norway spruce, 100–600 m. On a clear morning mist lies over the meadow and hides the far trees; the targets stay clear. |
| 713 | done as the club | Covered concrete line, fields, the default kit, latitude 50° N. |
| 714, 715 | done | Anatolian steppe to 1000 m; coast to 600 m with the sea on the right and 5 m/s from it. 749 done: three boats and five buoys, each at least 30° off the line of fire, and an open horizon over the water. |
| 716 | done | Snowy range at 1650 m and −5 °C, always white. Breath is not drawn. |
| 717 | done | Concrete tunnel, 25, 50 and 100 m: no wind, no mirage, no weather. 750 (moving rails) is not built. |
| 718 | there already | The pistol page is the steel area: plates that fall, a stop plate, "Yeniden" sets them up again, no paper lane near. Rifle gongs stand on the Texas ranch and the stage field. |
| 719 | done | "Etap sahası" (`field`): barricades, a roof, rocks, crossed steel, spools; six targets at 172 to 583 m whose distances are posted nowhere. `e2e/maps.cjs`, `e2e/stages.cjs`. |
| 751 | done | The boards at the targets carry 1 to 6, and the bar, the stage list and the brief use the same numbers. `e2e/stages.cjs`. |
| 721 | done | Winter air on every outdoor map; a test fires the same shot in both on five maps. |
| 722 | done | See 666. Nothing falls in the tunnel. |
| 723, 752 | done | "Poligonlar": a picture taken in the game, distances, altitude, noon air and wind. The same picture lies behind the loading bar (`e2e/pictures.cjs` takes them again). |
| 724 | not done | The campaign is not built. |
| 725 | valley only | Several firing points with their own targets. |
| 726, 727, 729 | done | Мішень №4 V on wooden stands, middle 1.2 m above the ground on every map; `e2e/maps.cjs` measures it. |
| 731 | done | The free camera stays within reach of the line and above the ground. |
| 732, 733 | already there | Birds in the sound and the valley's animals; flags, plants and cloud move. |
| 738, 739 | done | `e2e/maps.cjs n/4`, with `SHOT=dir` for pictures. |
| 734–737, 743, 747, 748, 753, 755 | open | |

### Phase 10

| Tasks | State | Note |
|---|---|---|
| 757–828 | waits for the owner | Bodies, hands and animation are to be talked about first. Nothing here was begun. |

### Phase 13

| Tasks | State | Note |
|---|---|---|
| 1013 | done | Pause: continue, new group, keys, photo, settings, home. |
| 1018, 1019 | done | Settings can be searched by their Turkish or English name, and each section resets alone. |
| 1060, 1064, 1075, 1085 | done for 13 pages | `e2e/routes.cjs`: both languages, 1280×720, 960×600 and a phone; `e2e/layout.cjs` for the range up to 3440×1440. The fire button was cut off in the smallest window. |
| 1034–1036, 1040 | done | The logbook shows the holes of each group; filter by kit, range, distance and time, sort by newest, smallest or farthest. |
| 1079–1081 | done | Forms name the field and its limits and keep what was typed; the share code copies itself. |
| 1016, 1023, 1047, 1050, 1057, 1078 | already there, not rechecked against the wording | |
| 1026–1028 | done | Fifteen words, each with a number. In text and tables the first mention opens by pointing, focus or click; Escape closes it (`src/terms.ts`). |
| 1067, 1068 | done | One message at a time, four seconds, the last twenty in the settings (`src/notice.ts`). |
| 1046 | done | Nothing on the range can be marked with the mouse; boxes for writing can. The right-click menu is off while aiming. |
| 1048 | done | Metric and imperial presets; temperature, wind, pressure and bullet speed each on their own (`src/game/readouts.ts`). |
| 1056 | done | "1 shot", "2 shots": one rule for every English line (`singular`). Turkish keeps the singular after a number. |
| 1058, 1059 | done | Search folds İ, I, ı, i alike; the page language is `tr`, so CSS capitals keep the dots. Checked in pictures. |
| 1061 | done | `?pseudo` in the address makes every line a third longer. It found settings running out of their cards; fixed, and `e2e/routes.cjs long` watches it. |
| 1063 | done | `npm run words`: missing, doubled and unused lines, and how much of each language is there. Seventeen unused lines removed. Ukrainian, Polish, German and Spanish hold 34 of 707 lines. |
| 1066 | done | Coach and wind card stay as they were left. |
| 1069 | done | The longest page change is 180 ms. The range's own picture fades in over 400 ms and holds nothing up. |
| 1071 | done | Each round button carries its key; a changed key shows at once. |
| 1072 | done | N starts a new group at once, no question asked. |
| 1076 | done | Last places on the title screen, three at most. |
| 1077 | done | "Sayıyla yaz" in the distance list; arrows walk the list. |
| 1086 | done | A missing page, lesson or stage says so and leads on. |
| 1007, 1008, 1011, 1017 | done | Eight menu entries or fewer, each with its rooms; sizes of type, corners, spacing and colours come from `src/design/tokens.css` and a test keeps them there; only gradients with a job are left. |
| 1009, 1010, 1029, 1031 | already there | One type face with even figures; range icons from one function; the title leads straight to the bench; the Academy needs no account. |
| 1012 | done | Escape shuts one thing at a time, then pauses, then leads back (`src/game/escape.ts`). |
| 1014, 1015 | done | Settings open over the range, so the group stays, and stand in sections. `e2e/settings.cjs`. |
| 1020 | done | A question before deleting a range or everything. A kit has no question but can be brought back. |
| 1021, 1022 | differs / there | H hides the panels. Distance stands at the bottom left and the shot card on the left, as the owner uses them. |
| 1024, 1025 | already there | `e2e/layout.cjs` at 1280×720; the lesson card folds. Not measured for each of the lessons. |
| 1030, 1032, 1033, 1049 | done | One question after the first shots, keys 1 to 3, 0 skips. Account offered once after a lesson, only where there is a server. `VITE_PUBLIC=1` adds a choice of three rifles; `VITE_MARKET=us` starts English in yards and inches. Seen only in tests, not in a built US version. |
| 1037, 1038 | done | The card prints in the player's units: A4 in metric, US Letter in yards. All letters are in the picture, so no font is missing. The Letter page has not been printed. |
| 1039, 1082, 1084 | done | Trends by rifle and distance; every axis names its unit; legends use the page's own ink. |
| 1041 | done | Kits, match history and own ranges say what to do next. |
| 1042 | differs | Questions are the system's own, with its order of buttons. |
| 1043, 1044, 1045, 1065 | done | 36 px with a mouse, 44 under a finger; one look for every state; tips after 400 ms, at once by keyboard (`src/tips.ts`); a smaller glass on a tablet so nothing is cut off. `e2e/controls.cjs`, `e2e/layout.cjs`. |
| 1051, 1055 | already there | Keys are typed, and `word()` does not compile without both languages. Server answers are put into words in `why()`. |
| 1052 | differs | Short lines stand beside their use as a Turkish and English pair instead of in a file. |
| 1053, 1054 | already there | Lessons, stages, parts and misfits carry both languages. |
| 1062 | done | Ukrainian, Polish, German and Spanish files stay, but the list no longer offers them. |
| 1070 | already there | Escape and V as asked. R reloads, so the replay is M. |
| 1073 | not needed | The picture never carries a name. |
| 1074 | done | `e2e/looks.cjs`. |
| 1083 | done | `groupInks()` gives the group of now, the one before and the best one their colours, on the group sheet and in the logbook, which now draws the group before as open rings. |
| 1087 | done | All 2171 Turkish texts were read on 2027-01-01; mixed words (spotter, retikül next to artı, çözücü) were replaced. A reading by a Turkish shooter is on the owner's list. |
| 1088 | part | The US build changes British spelling (`american()`). Terms were not reviewed by an American shooter. |
| 1089 | done | `growth` in the saved state (`src/data/schema.ts`): groups, daily scores, skill. Lessons and certificates are worked out from it. No experience points, on purpose. |
| 1116 | done | The ghost is the best group with this kit at this distance, not the best of all. |

### Phase 14

| Tasks | State | Note |
|---|---|---|
| 1091, 1092 | done | Mean error for zero, trigger, distance, wind and position over the last twenty groups that show it, with their number. |
| 1115 | done | Best group at each distance, rounds to the first zero, and the smallest wind error over five groups in a row. |
| 1117–1119 | done | Three exercises for ten minutes, each can be waved away for the day. One day off a week does not break the run. |
| 1121–1124 | done | Calendar, and a log for days on a real range with rounds and cost. A photo is measured on the paper page but not stored with the day. |
| 1145 | done | This week against the week before. |
| 1128 | done | Up to twenty groups are pinned in the logbook and never drop off the end. |
| 1141, 1142 | done | Two on one computer: turns, scores, rematch. Their groups stay out of the owner's progress. |
| 1090, 1120, 1154 | not done on purpose | No points for time or rounds, no reminders, nothing sold. |
| 1099 | part | Four career steps. Local, regional and national matches belong to the campaign, which is on hold. |
| 1100 | already there | `dailyChallenge`: UTC day and one seed for all. |
| 1094, 1098 | partly there, not rechecked against the wording | |
| 1103, 1155 | done | Five goals from Monday to Sunday, one each for trigger, zero, distance, consistency and the daily course. Earlier weeks and daily courses stay under "Geçmiş". |
| 1104 | part | Division from the typical error of the last twenty groups. No table against other players without the server. |
| 1108 | done | Thirty achievements, each for something shot or understood. |
| 1130 | done | On leaving the range: groups, mean, best, change against the groups before, and the next exercise. |
| 1144 | done | `goals.test.ts`, `growth.test.ts`, `practice.test.ts`. There are no experience points, so none are tested. |
| 1146 | done | Told after the group, beside the glass, for four seconds. |
| 1147, 1148 | done | "Vitrin": three achievements, the first saved kit, the best group on paper. |
| 1094, 1095, 1097, 1098 | done | Zeroing, changing distance, positions; each as a PDF with the name typed there and what was met (`src/game/mastery.ts`). |
| 1096 | not done | Left out with the rest of the wind school. |
| 1114 | done | Three hidden ones; only their number is shown. |
| 1125 | done | Rounds in the magazine are counted, reloading is free, the panels hide with U. |
| 1129 | done | A word after 1, 10, 50 and 100 hours on the line, and the totals on the progress page. |
| 1131, 1132 | done | Five different things to do with each range and each calibre. |
| 1158 | done | After more than fourteen days the title screen offers a warm-up. |
| 1159 | done | Weeks turn at midnight UTC, tested around both clock changes. |
| 1156, 1157 | does not apply | Daily and weekly courses are made from the date, so they work without a network. Nothing is ranked. |
| 1093, 1133, 1134, 1136, 1137 | already there | Results keep the best, so repeating earns nothing; old saves tested; one row per player and board on the server; career steps show what they need; "Bunu biliyorum" skips a lesson. |
| 1101 | done | Rifle, range, distance, wind and time left on the course card. |
| 1102, 1106, 1107 | done | The first attempt at a day's course is kept and goes into a code (`ZBC1.`). A friend answers within seven days, papers open side by side, points are counted again from the holes. No server. `src/game/challenge.ts`, `e2e/challenge.cjs`. |
| 1109, 1110, 1112 | done | "Sabırlı", "Tur bulundu", "Yardımsız 300" (readings hidden). |
| 1126, 1153 | done | Five colours for the furniture of the rifle, opened by achievements; the next one and what it takes are shown. Looks only. |
| 1143 | already there | Rematch in "İki kişi". |
| 1149 | done | "Ayın isabeti": four groups with one lent rifle, the same for everybody, earlier months kept. |
| 1156, 1157 | already there | Courses come from the date and need no network. |
| 1105, 1138–1140, 1151, 1152 | needs the server | The league is worked out from the scores of each week. Club goals and month templates wait for hosting. |
| 1127, 1135 | not done on purpose | No seasons to miss, and no points to queue. |
| 1111, 1113, 1150 | not done | Wind lessons and campaign are left out. |
| the rest | not marked yet | |

### Phase 11

| Tasks | State | Note |
|---|---|---|
| 826, 827, 841, 848, 850 | done | `gear.json`, `gear-sources.json`; 37 scopes, 14 suppressors, 13 supports. |
| 829–838 | done | See the later row: 134 rifles in eight classes. |
| 839, 843, 846, 849, 851 | done | The owner's kit, held by tests. |
| 863, 864 | done | Weight, length, power, velocity and drop at 100, 300 and 600 m; a saved kit next to it with differences in bold. |
| 865–868 | done | Search as you type, focal plane, unit, order, favourites. |
| 869 | done | Save, rename, duplicate, delete, undo. |
| 870–873 | done | Own rifle, load and scope, limits shown, comma accepted. |
| 874 | done | Every kit keeps its own zero. |
| 875, 892, 893 | done | File and code, shown before anything is saved. |
| 881–884, 887, 898–900 | done | `src/data/audit.test.ts`. |
| 891, 896, 897 | done | What was swapped when, "I own it", a note on each part. |
| 844 | done | 48 factory loads in `src/data/defaults.ts`. |
| 853–855 | done | See the later row. |
| 856, 895 | not done | 3D rack and scale comparison: Unreal. |
| 828, 840, 842, 845 (part), 847 | done | Checked by `src/data/audit.test.ts`; sight height 7.0 cm. Bullet length is worked out from weight, test-barrel length is not published for most loads. |
| 852, 889, 890 | done | Three general mounts and three named ones (Vortex CM-530 and CM-530-20, Spuhr SP-4602) with the maker's height, ring and cant. Sight height is the maker's height plus the rail over the bore, which is approximate and marked so. |
| 857, 858, 862, 885–888 | done | Each slot is a list with the working choices; "Do the parts fit?" says in one sentence what does not and why. A 5.56 barrel takes .223, never the other way; different threads name the adapter. Mass and length are added up. |
| 860 | done | Drag, arrow keys, zoom and reset on the gear page's model. |
| 859, 861, 876, 880, 894 | done | See the later row. |
| 877, 878 | done | Brands are plain text everywhere. `VITE_PLAIN_NAMES=1 npm run build` shows no brand, figures stay; the names are still inside the file. `src/data/plain.test.ts` |
| 879 | done | Prices with their source date; paid links are built, named as such and off (`SHOP_LINKS` is empty). |

### Phase 12

| Tasks | State | Note |
|---|---|---|
| 901–908, 982–984 | done | Range lessons in `src/data/lessons.ts`, question lessons in `src/data/workbook.ts`. Last group suggests where to begin, three levels of help, "I know these", resume, wrong answers come back. Single range lessons are open at any time, nothing is locked. `e2e/workbook.cjs` |
| 909, 912–919, 920, 927 (range part), 928, 931, 933–938, 950 | already there | Range lessons: scope, mount, bore, groups, measure, clicks, turret-dir, confirm, suppressor, bipod, loose-mount, npa, cold-confirm, focal-plane, safety. |
| 921–926 | already there | "Hocamın sıfırı" (`turret-turns`) and 50 to 100 m, checked by `e2e/regress.cjs`. |
| 910, 911, 927, 929, 930, 932, 939–947, 949, 986–992 | done | Seventeen question lessons with the solver's numbers for the player's own kit, and the five-fault exam. 941–943 are questions; the tools themselves are on the range. |
| 948 | already there | Side and top view in the Academy. |
| 951–953 | already there | Free practice: no clock, no stars, endless rounds, groups of 2, 3 or 5, a card after each shot and a verdict on the group. |
| 954 | done | Tracer, path, wind by number, trace, older holes and the detail of the card can each be turned off. |
| 955–961 | done | Training sheet in the pause menu: same group again with the same wind, turret and heat; fresh paper; turrets to zero; dry fire with trace; locked turret; first shot of the day; saved lanes. `e2e/training.cjs` |
| 985 | done | Free practice opens from the end of every question lesson. |
| 962–981, 993–1006 | not built | Range campaign. Left out after a stop; told to the owner. Stages (`src/data/stages.ts`) cover steel, timed and several-target shooting. |
| 972, 973 | changed by the owner | Hunting is real hunting with blood. |

### Phase 18

| Tasks | State | Note |
|---|---|---|
| 1386 | done | `src/data/properties.test.ts`: units, saves and kits on hundreds of made-up inputs from a fixed seed. It found that the club scope was lost at every start. |
| 1388 | done | `title`, `growth`, `kits`, `settings`. |
| 1384, 1385 | done | `npm run test:coverage`, floors 90% and 75% in `vitest.config.ts`, held in CI. Now 96% together; sound is left out, it needs a sound card. |
| 1387 | done | `e2e/sequence.cjs`: lesson, group, ten clicks move it 14.5 cm, zero in the book, new group on the zero. |
| 1389 | done, first run to be seen | `e2e/smoke.cjs` in Firefox and WebKit, nightly. |
| 1391 | done | Software drawing with one frame at a time; `still` and `draw` in `e2e/lib.cjs`. |
| 1392 | part | Nine scenes compared. There is one theme, the dark one. |
| 1401 | done | `e2e/soak.cjs`. It found a leak: sky light and far trees stayed on the card at each change of range (51 to 88 pictures in five rounds). Fixed: 48 in every round. An hour long run was not made here. |
| 1402 | done | `npm run lint` in CI, silent. No formatter: the lines are kept by hand. |
| 1393, 1432 | done | `src/game/storage.test.ts`: old, empty, broken and future saves. |
| 1395–1399 | done | `src/repo.test.ts`, `src/game/storage.test.ts`. |
| 1400 | done | `e2e/monkey.cjs`, 45 s, repeatable by seed. |
| 1403, 1405 | done | Strict types, tests and build on every pull request. |
| 1406 | done, first run to be seen | `.github/workflows/browser.yml`, nightly. No multiplayer load test. |
| 1408, 1409, 1417, 1437 | done | `src/repo.test.ts`. |
| 1414 | done | Version, commit and day on the settings page. |
| 1419, 1420, 1424 | done | `docs/qa-checklist.md`, `docs/known-issues.md`. No machine measured. |
| 1426, 1427 | done | `e2e/title.cjs`. |
| 1429–1431, 1435 | done | `e2e/regress.cjs`. |
| 1365–1383 | not done on purpose | No analytics are collected. |
| 1411, 1412, 1443 | needs the owner | Hosting account. |
| 1404 | done | npm cache by lockfile, range media by the hash of its list. |
| 1407 | done | A failed browser check leaves its picture for 14 days (`FAIL_DIR`). |
| 1413 | done | `docs/RELEASE.md`. |
| 1415, 1440 | done | Artifact `zero-book-release-notes`: changes and parts list (CycloneDX) of every build. |
| 1418 | done | Fresh clone, `npm ci`, tests and build ran without a hand. |
| 1421 | part | `e2e/speed.cjs`: about 7 ms from key and 5 ms from button to the shot, with drawing stopped. The gamepad is read once a frame. Not measured on a Mac. |
| 1422 | done | `node e2e/routes.cjs zoom`: every page at 80, 125 and 150% of a 1280 px window; 100% is the normal run. |
| 1423 | part | Resume on the next sound after a suspend. Changing the device is in `docs/qa-checklist.md`. |
| 1428 | done | `e2e/speed.cjs`: title in 1.5 s on a 9 Mbit/s, 170 ms line. |
| 1433 | done | `src/game/hands.test.ts` checks the printed card against the drop and the click; both cards use the same solver. |
| 1434 | done | `src/game/mute.test.ts` plays every sound at volume nothing and follows each to the ear. |
| 1436 | done | `npm run assets` checks every file against its hash, in CI and nightly. |
| 1438 | done | `.github/CODEOWNERS`. |
| 1441 | done | `npm ci` holds the lockfile; two builds of one commit are the same files. |
| 1442 | done | Web and API must end in 15 minutes; GitHub shows the time of every step. |
| 1410, 1439 | needs the owner | Hosting for previews; the rule for `main` is set in the repository's settings. |
| 1390 | done | `e2e/repeat.cjs`: a fixed clock and a fixed seed give the same hole to the last digit in two separate browsers. The other checks measure from the reticle, so chance does not decide them. |
| 1394 | part | `e2e/account.cjs` against the local server. |
| 1416, 1425 | part | Desks are split out of `src/main.ts`; the session still lives there. |
| the rest | not marked yet | |

### Phase 15

Server `server/live.ts`, shared rules `src/net/match.ts`, page and bar `src/matchDesk.ts`. How it works: `docs/multiplayer.md`. Checks: `server/live.test.ts` (18), `e2e/online.cjs` (three browsers, one match). Nothing is online anywhere.

| Tasks | State | Note |
|---|---|---|
| 1160–1163, 1178, 1179, 1197, 1230, 1231 | done | Node, `ws`, SQLite, one command. Messages are read one by one; the server flies every bullet with the game's own solver. |
| 1164–1172 | done | Eight seats and eight onlookers a room, public search by kind and range, six-letter codes, passwords, ready, open range, looking on. |
| 1173, 1174, 1177, 1227, 1229 | done | Five second count on the server's clock; wind from seed and time; the shot flies at once and is checked against the server. |
| 1175, 1176 | done | 10 a second, eased, held when nothing comes. Stance is sent as one value: matches are shot from the bench. |
| 1180–1182, 1186, 1187, 1194 | done | Turns or all at once, steel, teams, cups of 8 to 64, results, rematch by majority. |
| 1183, 1184 | already there | `#/together`: spotter's calls and coach's notes over a direct line, without this server. |
| 1185, 1225, 1226, 1228 | done | Club rooms; one rifle for all or everybody's own. |
| 1188–1193, 1207, 1208 | done | Written first, told after; sixty seconds to come back; new host; idle rooms go; stop and restart lose nothing. |
| 1195 | done | Full matches: mean 820 bytes a second for each player, worst single second of any player 21 KB. `docs/performance.md`. |
| 1196 | done | Only what changed is sent, and longer messages are compressed. |
| 1214, 1216–1220 | done | 100 bots for 30 minutes: 1068 matches, none lost. 120 bots: 100 in, 20 waiting. `docs/multiplayer-load-test.md` |
| 1215 | done | 100 bots for 4 minutes: 2.18 s of processor time a minute, tick 0.03 ms (worst 13.8), delay 0.8 ms (p95 3.1), no errors, 126 MB. In the container. |
| 1245 | done | Eight in one room 1150 bytes a second each, 100 players on the server 820 each. |
| 1198, 1199, 1238, 1239 | done | Line quality in the bar, old games told to reload, beat every five seconds. |
| 1200–1203, 1234, 1240, 1241 | done | Five ready-made lines in the reader's language; writing only for signed-in adults; mute and report. "Block" lasts for the room. |
| 1204, 1224 | part | Written down; TLS needs a host. |
| 1205, 1206, 1210–1213, 1223, 1242–1244 | done | |
| 1209 | part | Two servers on one database file send players to each other. Several machines need a shared database. |
| 1221 | part | The people on the next lanes fire and recoil when other players shoot. Nobody has a body of their own yet; animation waits for the owner. |
| 1222 | done | Same distance fall-off and slider as the other shooters, one shot every 120 ms at most. |
| 1232, 1233 | done | Last twenty matches. "My shots" lists ring, clock and place of each shot and flies any of them again from what the server kept. |
| 1235, 1236 | done | A replaced or closed code is refused; five wrong passwords shut the door. |
| 1237 | done, not seen live | Picks the quickest of several addresses; only one server was ever running. |
| 1246 | done | `/admin`. |

### Phase 16

How it works: `docs/backend.md`. Checks: `server/accounts.test.ts` (27), `server/server.test.ts`, `e2e/account.cjs`. Not online anywhere.

| Tasks | State | Note |
|---|---|---|
| 1247, 1248, 1250–1252, 1255–1259, 1261, 1262 | done | |
| 1249 | done | Kits, zeros, sessions and shots live inside the save instead of tables of their own: the game works without a server and the save is the one truth. |
| 1253, 1254 | part | Built and tested against a stand-in. The real ones need the owner's Google and Apple accounts. |
| 1260 | done | `docs/openapi.json` holds all calls; `npm run api:types` makes `src/net/api.gen.ts` and the game asks through it. Every call in the server tests is held against it. |
| 1263–1272, 1302–1308 | done | |
| 1273–1282 | done | |
| 1283, 1284, 1286 | done for online matches | Daily courses send holes, checked for count, pace and size, not flown from the aim. |
| 1285 | done | Day number and server seeds; the game sends none. |
| 1287–1296, 1298–1301 | done | `npm audit` finds nothing. |
| 1297 | not built on purpose | Photographs are never sent. |
| 1309–1318 | done | 1318: 100 people, 2000 calls, figures in `docs/backend.md`. |

### Phase 17

| Tasks | State | Note |
|---|---|---|
| 1319–1323, 1325–1329, 1331, 1332, 1334, 1335 | done | Nothing is locked; `SELLING` is false. |
| 1324, 1330 | part | Built for Stripe's test side and tested against a stand-in. Needs the owner's Stripe account. |
| 1333 | open | Nothing is locked, so there is nothing to preview. The pricing table names what would be. |
| 1336 | done | A range is one JSON file (`src/data/packs.ts`). The Ranges page saves one of ours as a start, takes a changed one in and removes it. Every value is checked first (`partner.ts`). `e2e/packs.cjs` plays it. |
| 1337–1342 | done | PDF through the print window. |
| 1343–1345 | done | The list of shops is empty, so nothing shows. |
| 1346–1364 | done | 1350: prices wait for the owner. |

### Phase 6, 467–492

| Tasks | State | Note |
|---|---|---|
| 467, 468, 470, 472 | done | One seeded wind for bullet, flags, plants and glass; three zones, blended in the solver. Zones are thirds of the lane, not figures of the map. |
| 469, 475 | done | Clock hours in `src/game/wind.ts`; every map has its own wind and unrest. |
| 471, 487 | done | A gust walks down the lane from the side it comes from (`air.test.ts`), and the wind is heard as it changes. |
| 473, 474 | part | Less wind at the bench than out on the lane. No height profile and no lee behind the house: the figures are for bullet height. |
| 476–481 | done | Flag angle is the field rule of 15° for each m/s, not a measured table. Sock and flag at near, middle and far. |
| 482, 483 | done | Seed fluff or dust in dry air on High and Ultra, drifting with the near wind and never in the glass. The dust of a hit takes up the wind of its distance. |
| 484–486 | done | Only in the glass, leaning with the wind, by hour and place. |
| 488 | not changed | The card keeps its numbers: the owner uses them. |
| 489–492 | not built | They belong to the wind-call tools that are on hold. |

Phase 14, checked again:

| Tasks | State | Note |
|---|---|---|
| 1138, 1139 | done | The correction advice can be changed between attempts; with it on a result goes to its own table, and practice counts either way. |
| 1140 | done | The owner sets the month's far distance and wind at `/admin`; without a server the usual order of months runs. |
| 1150 | not built | A course about wind belongs to the work on hold. |
| 1151, 1152 | done | A month's number of groups for a club, added up from the members' saves without names. |

### Leftovers of phases 8 and 9, the Mac list and Unreal

| Task | State | Note |
|---|---|---|
| 623 | done | `mixLight` and `src/render/skyBlend.ts`: sun, air, lamps and sky pass into each other in 1.6 s. |
| 628 | done | SMAA on High and Ultra. TAA weighed and refused, see DECISIONS. |
| 640 | done | Five or more ground covers on every outdoor range (`src/data/lands.ts`, tested). |
| 641 | was there | Turn, size and tint are random per plant. |
| 642 | done | Taller growth along the fences, low growth in clusters, corridor tested. |
| 645, 646 | done | Single trees on three ridges, woods without stripes, haze that matches the land. Looked at through the glass at 7x on five ranges. |
| 647, 652 | done | Anodised receiver, phosphate barrel, polymer, steel controls; wear on edges and where hands go. |
| 651 | part | 10.3 in legs with rubber feet on an M-LOK head, as on the maker's page. The gear page sets the leg length and shows it. On the range the legs stay at full length, because the height of the bore is part of the ballistics. |
| 749 | done | Three boats and five buoys on the coast (`boats.ts`). |
| 750 | waits | People who move: with the animation talk. |
| 413 | done | A miss leaves a cross where the bullet crossed the plane of the target; a switch in the settings turns it off. |
| 460 | done | New group changes the sheet: outside the old one drops and a clean one comes up, in the tunnel the rail brings it to the line and back. Nothing waits for it; a shot ends it. |
| 653 | done | SAFE, SEMI, 5.56 NATO and power numbers only. |
| 655 | done | Curved, coated lens that mirrors sky and line. |
| 661 | done | Woven cloth; the bag rises when the breath is held (`e2e/bench.cjs`). |
| 670 | done | Far blur in title and lane pictures only. |
| 690 | done | `src/data/surfaces.ts` and `src/render/materials.ts`. Older range parts still have their own timber and steel. |
| 694, 701, 703, 705 | done | Six numbered lanes, tool shed, rack, spares, prone mats with their own stands. |
| 698 | done | Two bottles, a notebook and a pencil on the next bench, seen from the wide camera. |
| 728 | done | Looked at in yards on the club range: 27 yd, 55 yd. A leg that covered the last letter was moved behind the board. |
| 734 | done | 5, 15 or 30 minutes from noon to dusk in the range settings; `e2e/bench.cjs` picks one and sees the sun under way. |
| 735–737 | done | 20 targets, limits and overlap checked while typing, JSON file out and in. |
| 740 | done | All eleven ranges on the same path at High, one at Medium (`docs/performance.md`). Counts only: times need a real card. |
| 742–744, 747, 748 | done | Drains, gravel, lamps, clubhouse, snow tracks, duckboards. |
| 753 | open | Built and tested as data (`src/data/ambience.ts`); nobody has listened to it. |
| 755 | done | F3 twice: corridor, stands, solids, wind zones. |
| M2 | part, needs owner | The unsigned route is in `docs/RELEASE.md`. Signing needs the account. |
| M8 | open | Speed test in the desktop settings, unit tested. It has not run in the app or on a MacBook. |
| M11 | done | Space is the trigger key. Force-click is not reported by Chromium. |
| M15 | prepared, off | Address only with certificate and `ZB_UPDATES=1`, tested. Nothing published. |
| M18 | done | Under 5 s on the CI Mac, about 310 MB. KTX2 for the ground textures judged not worth it. |
| 895 | done | Two or three rifles to scale on the gear page. Schematic shapes. |
| Unreal data | done | Seven more tables. No editor has imported them. |

## Phases 19 and 20 (1444–1546)

Checked with `e2e/access.cjs`, `release.cjs`, `help.cjs`, `routes.cjs` and the unit tests, all in software drawing. After the last merge only tests, types, lint, build and `check-dist` were run again, no browser checks.

| Task | State | Note |
|---|---|---|
| 1444–1449 | done | axe: nothing serious or critical on 14 pages in three themes, the range and five panels. Focus stays in a panel and goes back. Results can be told to a screen reader. Interface 90–150%. |
| 1450–1453 | done | Large text, high contrast, three colour profiles whose pairs are tested for the eyes they are made for; the hit card says İSABET or ISKA in words. |
| 1454–1456 | done | Less movement, recoil picture, muzzle flash; a gate lets no more than three flashes into a second, tested. |
| 1457, 1458, 1467 | done | Sound captions with sign, source and size. There is no recorded speech in the game. |
| 1459, 1461 | there already | Every key can be changed; the left-handed layout moves the panels only. |
| 1460, 1464, 1465 | done | Breath and fine aim as switches, vibration off with "less movement", one-press trigger written beside the result and kept off shared tables. |
| 1462, 1463 | done | The cross walks every page and panel, buttons carry the pad's names. Checked with a made-up pad, never with a real one. |
| 1466 | done | Heat shimmer, unsharp surroundings and glow apart. The game has no motion blur and no colour fringes. |
| 1468 | done | Stages without a clock, marked beside the result. |
| 1469 | done | First shots, pause, menu and academy with the keyboard alone. |
| 1470 | done | `e2e/padstart.cjs`: empty save, pointers, first shot, first question, pause, menu, Academy, lesson with the pad alone. It found that the question after the first shot could not be answered with a pad. |
| 1471–1473 | part | Drafts in `docs/legal/`. A lawyer has to read them. |
| 1474 | done | Nothing that needs a yes is stored, so there is no box. |
| 1475–1478, 1490 | there already | Server and account page (Phase 16); listed in `docs/compliance.md`. |
| 1479, 1487, 1492, 1495 | done | `docs/compliance.md`, `SECURITY.md`. Nothing was sent. |
| 1480 | part | The names are listed; the review is a lawyer's. |
| 1481 | done | Help page and store texts. |
| 1482, 1483, 1484 | done | Every shipped range file is on the list with its source; the unused Draco decoder is out; the build check looks for Unreal material. |
| 1485 | done | `THIRD-PARTY.txt` in every build. |
| 1486 | owner decided otherwise | The hunt keeps its blood. No people are shot at. |
| 1488 | done | `src/data/shops.ts`: a link shows only in the countries it lists, never when the country is unknown, and the list is empty. |
| 1489 | done | The list keeps address, time and the version of the privacy text, and takes nobody without a yes. |
| 1491 | needs the owner | Hosting. A proposal stands in `docs/compliance.md`. |
| 1493, 1494 | done | Policy in every build without foreign or inline scripts; `scripts/check-dist.mjs` in CI. |
| 1496 | done | `docs/release-candidate.md`. |
| 1497, 1499–1501 | done | `e2e/release.cjs`: clean profile, no line, a second release that waits for a yes, notice on the pages for two. |
| 1498 | part | `public/_headers` and `scripts/serve-dist.mjs` do it on a desk. Hosting is the owner's. |
| 1502, 1503 | there already | The Mac app. |
| 1504, 1505 | part | `landing/index.html` in both languages with one picture from the game. Play link and list are off. |
| 1506 | needs the owner | Shot list in `docs/launch.md`. It has to be recorded on a real Mac. |
| 1507, 1511 | done | `scripts/store-shots.cjs`: seven pictures at 1920 × 1080 and nine Steam and itch.io images, all taken and looked at. Drawn in software; take them again with GPU=1 before the store opens. |
| 1508, 1509, 1540 | done | `docs/launch.md`, both languages. |
| 1510 | open | No measurement on a real graphics card. |
| 1512 | done | `VITE_DEMO=1 npm run build`: nine lessons, two ranges, two stages (`e2e/demo.cjs`). The app on Steam is the owner's. |
| 1513 | part | Steps written, the game runs inside another page. The itch.io page needs the owner. |
| 1514 | done | Sound, mouse lock, full screen and save inside another page (`e2e/release.cjs`). |
| 1515 | part | Form with a yes, switched off. |
| 1516, 1517, 1538, 1539 | done | Help page; nothing is sent by itself. `e2e/help.cjs`. |
| 1518, 1520, 1522–1524 | done | `docs/beta.md`. No invitation was sent. |
| 1519 | done | `/admin` lists the open codes and takes one back, with the rights it gave. |
| 1521 | done | `scripts/beta-board.mjs`, its sums are tested. No real file yet. |
| 1525–1529 | needs people | Sheets and rules are in `docs/beta.md`; nobody has played. |
| 1530–1533 | part | `docs/investor.md`. No market figure is given because none was found. Ballastic's page could not be read. `e2e/tour.cjs` plays the demo route on a clean profile, without its hunting step. |
| 1534, 1535 | done | `docs/runbook.md`, `landing/maintenance.html`. |
| 1536, 1537 | needs the owner | `scripts/uptime.mjs` is there; addresses and receivers are not. |
| 1541 | done | `e2e/release.cjs` on the built files: clean profile, a save written by the code of the first release, and a return with no line. |
| 1542 | left to the multiplayer work | |
| 1543 | open | Needs a real graphics card. |
| 1544 | part | Table in `docs/release-candidate.md`, several points open. |
| 1545 | done | `HANDOFF.md` gone through on 1 January 2027: state by what it waits for, traps, next steps; stale tables removed. |
| 1546 | done | `npm run release` packs game, trial, notices, pictures and check sums into `release/` and sends nothing. Going public waits for the owner. |

## Third worker: rifles, kit, and the numbers 1–465 that had no state

These rows replace "not marked yet" and "not rechecked" above for the same numbers.
"Already there" means the code or a test named here was found; it does not mean that every word of the task was measured.
"Unclear" means that no proof was found in a short search, so it counts as not done until somebody looks.

| Tasks | State | Note |
|---|---|---|
| 829–838, 844 | done | 134 rifles, 15 to 18 in each of the eight classes, 46 loads, sources in `data/gear-sources.json`. Federal and CCI publish coefficients without saying which table; they are used as G1. |
| 853–856, 859, 861, 876, 880, 894 | done | Brakes, stocks, slings, instruments, live 3D kit, picture list, gun safe, kit card (`e2e/safe.cjs`). EFAB and SureFire recoil figures and the thread adapter's weight are "unverified"; part shapes are approximate. |

### Phase 0

| Tasks | State | Note |
|---|---|---|
| 13, 20 | already there | `e2e/bugs.cjs`, `reticleArt.test.ts`. |
| 50 | differs | Menus and the title never draw more than 30 pictures a second, from the start. |
| 65, 67 | already there | `e2e/phase0.cjs`: no shot after losing the window, three window sizes. |
| 87 | already there | Group figures take every shot of the list; nothing joins holes. |
| 93 | already there | The 2D range is gone; unknown addresses open the title. |
| 24 | done | The save of the first release opens with zero, lessons, book and gear (`e2e/release.cjs`). |
| 71, 83 | done | The centred target stays within 0.2 MOA from 2x to 7x, and nine spots of the view button each take one click (`e2e/glass.cjs`). |
| 49 | part | 60 pictures a second needs a real Mac. |
| 12 | done | Every button, link, field and list on thirteen pages at rest, under the pointer, focused, pressed and switched off, in the light, dark and high contrast themes: 4.5 to 1. `e2e/contrast.cjs`. |
| 58 | done | "Klik hesabı" has a 3D turret, buttons for one click, and two sheets where the hit walks 0.7 cm at 50 m and 1.5 cm at 100 m. `e2e/clickbench.cjs`. |
| 9–11 | waits for the owner | Body and hands belong to the animation work. |
| 27, 48, 59 | not built | |
| 41, 42, 44 | blocked | No licensed music or menu recordings. |
| 4 | done | `node scripts/store-shots.cjs aim-50 aim-100 aim-300` zeroes in and shoots at the three distances. First set of 1 January 2027 in `docs/baseline/`; nothing from before the work exists. |

### Phase 1

| Tasks | State | Note |
|---|---|---|
| 104, 110, 111, 113, 115, 129, 134, 142, 144–146, 156, 158, 177, 180 | already there | Glass target follows its size, instanced plants sorted by pixels, per camera lists, shaders built while loading, text written only on change, preview closes its context, shadows refreshed on need. 144 uses live shadows that are kept, not baked ones. |
| 163 | differs | 32 recordings at once on every preset, oldest first (`mute.test.ts`). |
| 170 | done | "Choose the picture for this machine" in the settings; the Mac app had its own. Not pressed in a browser. |
| 105 | done | Depth of field belongs to pictures of the place only. Around the glass stands a plain blur. |
| 106 | done | No picture of the range is drawn behind another page (`e2e/glass.cjs`). |
| 109 | done | All neighbouring sheets, backers and posts are merged into four draws, however many stands there are. |
| 166 | done | `e2e/perf.cjs` fails the browser run above 300 calls on Low or 1,200 on High. |
| 178 | done | Holes of one look are one draw: sixty cost no more than eight. |
| 181 | done | Effects are uniforms set with each picture; only the preset builds the chain anew. |
| 103 | done | A disc before the eye keeps the land behind the glass from being coloured in, on top of the half size. |
| 148 | done | The contact shade is worked out at half size where it runs, on High and Ultra. Medium goes without, which costs less still. |
| 149 | done | Low has no chain at all: tone mapping and the card's own edge smoothing. See DECISIONS.md. |
| 179 | done | Joined still parts no longer work out their place each frame. |
| 108 | done | Benches, roofs, fences and still props are joined where they share a material (`src/render/batch.ts`). |
| 116 | done | Plants and stones under two pixels across are not drawn: grass below 16, stones below 10, trees below 2. Targets and flags are never left out. |
| 119 | part | No simpler people: on the range they all stand at the firing line, close to the player. |
| 172 | done | `src/render/loadOrder.ts`: the rifle and the shooter load first, everything else waits for the rifle, four seconds at most. The target is drawn by the game and needs no file. |
| 114, 117, 120, 121, 124–127, 133, 135–139, 153, 155, 159–162, 173–176, 182 | not built | One bundle, one texture size, one pace for people. 155 and 153 may have come with the other workers. |
| 150 | needs the owner | Hosting. |

### Phase 2

| Tasks | State | Note |
|---|---|---|
| 192, 198, 203, 205, 207, 220, 224–226, 239–241, 246, 247 | done | `holds.ts`, `lot.ts`, `holds.test.ts`, computer sheet. Lot spread (6 m/s) and powder figure (0.75 m/s per °C) are typical values, not a maker's. |
| 218 | done | Stability is told only when it is low. |
| 231 | already there | Each suppressor state keeps its own zero. |

### Phase 3

| Tasks | State | Note |
|---|---|---|
| 257–265 | already there | `reticleArt.test.ts` counts pixels at several sizes. |
| 267–273, 276–279, 283, 299, 300, 308, 317, 321, 323, 326, 327 | already there | 308 is a sentence, not a drawing. 327: the drums are drawn, the caps cannot be taken off. |
| 285 | done | The one scope with a lit reticle has a brightness from 0 to 100. |
| 287, 288, 289 | done | Colours part a little near the rim on High and Ultra, a faint sheen on the upper rim, blur around the glass. No distortion: see DECISIONS.md. |
| 280, 281, 286 | done | `eyeBox()` in `src/render/scopeOptics.ts`: a dark crescent from the side, a dark ring when too near or too far. Both on the range, in Setup. |
| 293, 294, 295, 297 | done | The cap large beside the panel while it turns: numbers, arrow, mark, whole turns. Paint line and loose cap under "Kule notu" (`src/turretFace.ts`, `e2e/cap.cjs`). |
| 315 | done | Key 1: spotting scope on its tripod, 20–60×, its own ring (`src/spotting.ts`). Not in matches, and the valley has its own flight camera. |
| 319 | done | `e2e/reticles.cjs`: five reticles at three powers against stored pictures; it notices another reticle and marks a tenth too large. |
| 304 | done | Scopes track true. Only the worn example scope in the exercises does not. |
| 305, 306 | done | Box test and tall target in the exercises (`drills.test.ts`). |
| 312 | done | The bubble stands on the rim under the glass when a level is mounted, and nowhere else. Looked at. |
| 302 | done | The panel shows the turret now and after ("0 → +6"); only the button turns it (`src/dialDesk.ts`). |
| 311 | done | Button "Mount the scope" on the gear page: both rings, eye distance and lean of the cross, seen on the model and through the glass. `e2e/mount.cjs`. |
| 266, 274, 275, 282, 284, 290, 291, 296, 328–330 | unclear | |
| 310 | done | See 311: a remounted or replaced scope keeps its zero, shown as not confirmed. |
| 316 | done | Target camera: a still every two seconds with its age, switched on in Setup (`src/targetCamera.ts`). |
| 307, 313, 314 | not done | Tape and bore tools. |
| 331 | done | The large picture of the hit (key I or a click) shows the sheet with every hole of the group. |

### Phase 4

| Tasks | State | Note |
|---|---|---|
| 333, 334, 340, 350, 351, 371, 374–376, 378 | already there | Settings page, `feel.test.ts`, `controls.test.ts`. |
| 335, 337, 344, 349, 352, 353, 355, 358, 360, 362–368, 382, 389 | already there | `aim.test.ts`, `feel.test.ts`, `handling.ts`, dry fire, lessons. |
| 393, 395 | done | Breath pause and second shot in the exercises. |
| 354 | done | Bars for air and trigger beside the fire button: in the guided mode, always or never, as set. |
| 359 | done | The trigger bar has a line at the wall and changes colour behind it. |
| 392 | done | F3 names position, bipod, rear bag, sling and the sway they leave. |
| 361 | part | Read from the trace, never added by chance. |
| 372 | done | Five rounds and 1.8 s in a stage or a match; in practice the next magazine is there at once. |
| 336, 348, 356, 357, 369, 370, 373, 386–388, 390 | not built | |
| 381, 383, 385, 391, 394, 398 | not done | |

### Phase 5

| Tasks | State | Note |
|---|---|---|
| 400, 401, 403–408, 415–419, 421, 422, 425, 428, 432, 433, 436, 437, 439, 440, 452–454, 462, 466 | already there | `flight.test.ts`, `hitReport.test.ts`, `analysis.test.ts`, `paperScan.test.ts`, `e2e/flight.cjs`. |
| 399, 402, 409–411, 420, 424, 429, 430, 438, 443, 447, 456–459, 463–465 | already there | Seen in the code or on the screen. |
| 431 | done | Two drawings side by side on the group card, same scale. |
| 445 | done | The replay switches between a stretched height and the true proportions, and names the factor. |
| 423 | done | Ring on paper, diamond on steel, cross for a miss, besides the colour. The cross was looked at, the other two share its code. |
| 434 | done | Under three shots the card says not to turn yet and how many more to fire. |
| 435 | done | The large picture lists every shot of the group with its ring and clock. |
| 414 | done | At most the last 100 marks on a target, drawn with kept meshes. |
| 441 | done | The top view shows the way without wind, and where the three winds meet when they differ. |
| 455 | part | 455: the maker gives A2. |
| 449 | done | "Save as video" in the slow replay, WebM or MP4 by what the browser can write; hidden where it can write neither (`e2e/film.cjs`). The film is the 3D view, without the numbers. |
| 412, 446, 461 | not built | |

### Phase 18 and the MVP list

| Tasks | State | Note |
|---|---|---|
| 1392, 1394, 1416, 1421, 1423 | still part | 1392: there is one theme. 1394: cloud saves against the local server only. 1416: the session still lives in `src/main.ts`. 1421, 1423: a real Mac and a real change of sound device are needed. |
| MVP 10, 28, 34 | still part | Nothing added here. |
| MVP 32, 33, 35, 36, 39 | needs the owner | Prices, brands, partner accounts, a store for a companion app. |
| 1074 | done | `e2e/looks.cjs`: six screens in both languages. It checks that they are drawn; it does not compare them with a kept picture. |
