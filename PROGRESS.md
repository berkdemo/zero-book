# Progress

done = built and checked · part = something is missing, named in the note · open = not started · needs owner = needs an account, a purchase or a real person

Order of work: Mac app (M) → additions (V, G, F, P) → 60 fixes → 50 MVP tasks → backlog 1–1546.

## Mac app

| Task | State | Note |
|---|---|---|
| M1 | done | arm64 and universal. CI builds the universal .dmg, mounts it and starts the app. |
| M2 | part, needs owner | .dmg done. Signing and notarizing need an Apple Developer account. |
| M3 | open | Metal through ANGLE (WebGL2) today; the graphics card and backend are logged. WebGPU port: see DECISIONS.md. |
| M4 | done | 30/60/120/unlimited and V-Sync. 120 Hz not seen on a real screen yet. |
| M5 | done | 3D at 0.75 of Retina, UI and reticle at full. |
| M6 | done | The CI check fails on any remote request. |
| M7 | done | Shaders are built behind the loading screen. Range ready after 18.2 s on the first start, 5.1 s on the second (CI Mac). |
| M8 | done | Presets and first-start test. Targets not measured on a real MacBook. |
| M9 | done | Battery life not measured. |
| M10 | done | |
| M11 | part | Chromium does not report force-click. Space is the trigger key on a trackpad. |
| M12 | done | One Esc frees the mouse and pauses. |
| M13 | done | Not tried with a real gamepad. |
| M14 | done | Cloud save comes with accounts (MVP 26). |
| M15 | part, needs owner | In the app, but off until releases are signed. macOS only updates signed apps. |
| M16 | done | |
| M17 | done | |
| M18 | part | Title after 3.3 s, then 1.4 s; app about 310 MB. Models are Meshopt + KTX2, ground textures are still JPEG (21 MB). |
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
| 23 | part | Slow replay with path and wind; recordings as files. No video export. |
| 24 | done | Paper photo log beside the simulator. |
| 25 | open | Needs the mail service. |
| 28 | part | Two games on one range (one shoots, the others watch). Everyone shooting at once is not built. |
| 29 | done | Coach line with notes and recordings. |
| 32, 37 | test only | Prices are a draft, sales are pretend, nothing is locked. |
| 33, 35 | part | docs/PARTNERS.md. No brand has been contacted. |
| 34 | part | Club table, student reports, certificates. Seats need the server. |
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

Read in full. Only Phase 0 has been marked number by number so far. The other phases hold much that already exists in the game, but nobody has checked them against their own wording yet, so they are not marked.

### Phase 0

| Tasks | State | Note |
|---|---|---|
| 8, 61, 64, 68, 69, 73, 76, 77, 81, 84–86, 88, 89 | already there, not rechecked against the wording | Covered by earlier work and its tests; the exact numbers in the tasks were not measured again. |
| 23, 25, 26, 30–32, 34–38, 43, 51–56 | done | New title screen over the live range: own rifle on the bench, wordmark, menu, quick start, guest summary, language, mute, news. `e2e/title.cjs` checks five desktop sizes, two phone widths, the keyboard and the way back. First launch opens the bench itself instead of the Academy. |
| 28, 29 | done, not measured | 26 second loop, one degree of mouse parallax, both off with reduced motion. |
| 33 | part | Continue returns to the last lesson, stage or range with distance and turrets. An unfinished group is not kept. |
| 39, 40 | done | Today's course with the best score. Together needs no server, and the menu says so. |
| 41, 42 | open | No music. A track has to be chosen by ear. |
| 44 | open | No menu sounds. |
| 57 | part | Without WebGL the menu works on a plain ground, without a still picture. |
| 60 | open | No side-by-side with Ballastic was made. |
| 74, 75 | done | An unreadable save is set aside and told; a full disk is told with a way to save a file. The full-disk case has no browser test. |
| 79, 92 | done | Unknown addresses open the title. A page that breaks offers reload and main menu; the last has no browser test. |
| 90 | open | A lost graphics context is not handled by our own code or tested. |
| 1–7, 9–22, 24, 27, 45–50, 58, 59, 62, 63, 65–67, 70–72, 78, 80, 82, 83, 87, 91, 93, 94 | not marked yet | To be checked one by one. |
