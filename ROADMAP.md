# Zero Book roadmap

The owner approved all 20 ideas. Phases keep the first version playable. Later work plugs into the modules named here; it should not rewrite the solver, the profile schema, or the range session.

Default kit: Springfield Armory Saint, .223 / 5.56, **STS FMJ-BT 55 gr**, 16 in barrel, 1:8 twist, 7.0 cm sight height, SIG Whiskey3 2-7×32, half-MOA clicks. Units: metres, centimetres, MOA. Language: Turkish, with English.

## Phase 1 — playable MVP (this build)

Zeroing Academy, sandbox, DOPE book, Saint and .308 profiles, 3D range, breath / trigger / pulse.

Built now because they sit on the same bench loop:

| # | Feature | Where it lives |
| --- | --- | --- |
| 20 | Safety lesson: four rules and range commands | `src/data/lessons.ts`, academy lesson `safety` |
| 5 | Real target papers at exact sizes | `src/data/targets.ts`, range target picker |
| 6 | Shooting positions and their wobble | `src/game/shooter.ts` |
| 7 | Bipod, rear bag, sling change stability | `src/game/support.ts` |
| 8 | Cold bore and barrel heat | `src/game/barrel.ts` |
| 9 | Parallax and eye-position shift | `src/game/parallax.ts`, eye slider on the bench |
| 10 | Wind-reading lesson | academy lesson `wind` |
| 3 | Group-shape error analysis | `src/game/analysis.ts` |
| 15 | Slow-motion shot replay | `src/game/replay.ts`, replay strip after each shot |
| 13 | Printable DOPE card, 50–300 m | `src/dope/card.ts`, DOPE book print view |

## Phase 2 — tools on the same range

| # | Feature | Slot |
| --- | --- | --- |
| 2 | Live weather for the shooter’s place | `src/weather/provider.ts` — manual atmosphere today, a fetch later. Solver already takes temperature, pressure, humidity. |
| 4 | Trigger and breathing drills | reuse `src/game/shooter.ts` without a live cartridge |
| 16 | Range estimation with the reticle | target sizes in `src/data/targets.ts` plus hash marks |
| 17 | Two loads or two scopes, same wind | two `RifleProfile`s through the same solver |
| 14 | Short voiced cues, Turkish and English | `src/i18n/coach.ts` lines, audio later |

## Phase 3 — records and coaching

| # | Feature | Slot |
| --- | --- | --- |
| 1 | Photo of a real target, hole detect, click call | `src/import/targetPhoto.ts` — output is the same group centre the bench already measures |
| 12 | Daily 10-minute plan, chart, streak | session log beside the DOPE book |
| 18 | Certificates: Zeroing Basics, Wind Reader | `lessonsDone` already records completions |
| 11 | Spotter mode, later two players | replay trace is the spotter’s view of one shot |

## Phase 4 — the rifle in the hands

| # | Feature | Slot |
| --- | --- | --- |
| 19 | Detailed Saint model: magazine, safety, bolt hold-open | `src/render/` weapon layer; ballistics stay in the profile |

## Campaigns after the academy

`src/data/campaigns.ts` already lists range training: paper at 100 m, steel at 200 m and 300 m. Hunting and qualification stay later, and stay training targets only.

## Maps

The range list lives in `src/data/maps.ts`. A new map is a data row and a builder branch.

| Map | Status | Character |
| --- | --- | --- |
| Club range | Open, default | Covered firing line, benches, 25–300 m |
| Texas ranch | Open | Hot, dry, gusty, hard noon light |
| Wyoming high plains | Roadmap | Long distances, strong crosswind |
| Appalachian hardwood valley | Roadmap | Swirling wind, shade and light |
| Arizona desert | Roadmap | Heat haze, bright light |
| Snowy mountain range | Roadmap | Cold, thin air, low light |
| Indoor 100 m tunnel | Roadmap, optional | Still air, artificial light |

## Training

Training is the free bench: any open distance, target, wind and rifle, 2-, 3- or 5-shot groups, unlimited ammo. An empty magazine does not end the session. Campaign ammo rules, if a later campaign uses them, stay out of training and lessons. Stars are not the point of the academy.

Scored faces: Мішень №4 V (the owner's blue ring target), ISSF 50 m rifle, and NRA SR-1. The reference photo is `docs/reference/mishen-4-v.jpg`.

## Market-inspired features

Owner-approved list. Quick pieces that fit the current bench are in this build. The rest stay later and keep the same visual system. Training stays untimed, with no stars and unlimited ammo.

| # | Feature | Inspired by | This build |
| --- | --- | --- | --- |
| 1 | Post-miss side and top trajectory, showing why the shot left the paper | Holdover | MVP, after a miss |
| 2 | Turret box test; budget scopes can fail to track | Pastill | MVP, box-test button and tracking error |
| 3 | Chronograph trues muzzle velocity against the box figure | Pastill | MVP, gear page |
| 4 | Cheap rangefinders and wind meters have error bands | Pastill | MVP, instrument tier |
| 5 | Positions and supports: prone, sitting, kneeling, standing, bipod, rear bag, barricade | Holdover | MVP, already on the bench; position picker on the training bar |
| 6 | Weather and time of day: cool morning, midday mirage, evening light | Holdover | MVP |
| 7 | Timed strings and pop-up targets, separate from training | — | Roadmap |
| 8 | Opt-in leaderboard, submitted only if the player agrees | — | Roadmap |
| 9 | Steel ding delayed by time of flight plus the sound’s return | Pastill | MVP |
| 10 | Maps from real US elevation data | Pastill | Roadmap. Club and Texas stay authored ranges. |
| 11 | Career mode with credits and upgrades that change ballistics | MILE OUT | Roadmap |
| 12 | Two-player spotter match with a 6-digit join code | MILE OUT | Roadmap |
| 13 | Gamepad support, Xbox and PlayStation layout | — | MVP, standard mapping |
| 14 | Targets visible past 800 m | Call of the Wild | MVP on the Texas line: 400 m through 2000 m, longer draw distance |
| 15 | Hunting mode: retained energy and shot angle, no gore | Way of the Hunter | Roadmap |
| 16 | Walkable armory wall | Zero Caliber | Roadmap. Gear builder is the MVP picker. |
| 17 | Range builder: place targets, save and share | Peerless VR | Roadmap |
| 18 | Linked rangefinder and wind meter feed the ballistic card | — | MVP |
| 19 | Tap a hole to see the muzzle trace around the trigger break | MantisX | MVP |
| 20 | Voice coach after each shot, Turkish and English | MantisX | MVP |
| 21 | Drill library with measurable scores | MantisX | Roadmap |
| 22 | Split times and recoil recovery for 2- and 3-shot groups | MantisX | MVP, split time after the second shot |
| 23 | Random-start par timer with beep and voice | dry-fire apps | Roadmap. Training stays without a timer. |
| 24 | Calendar training log and per-drill charts | — | Roadmap |
| 25 | Take the DOPE card to a real range, photograph the target, compare | — | Roadmap |

## Gear

The gear page reads `src/data/gear.json`. The default loadout is the Springfield Armory Saint, 55 gr, with the owner’s AFTactical S44 mounted. Published figures come from manufacturer pages. POI shift, velocity change after mounting a can, tracking error, sight height and laser height over bore are marked approximate where the maker does not publish them. Mounting, removing, or changing baffles on the S44 clears the saved zero so the player re-checks it. Lesson 10, Mount your suppressor, walks that check.

Brand names are for this private build. Review trademark licensing before a US commercial launch.

## Owner list, December 2026

All 17 are approved. Quick pieces that fit the current bench are in this build. The rest stay later and keep the same visual system.

| # | Feature | This build |
| --- | --- | --- |
| 1 | Turret re-index lesson: slip the cap and put 0 on the index line | MVP, lesson `reindex` |
| 2 | Click log: turret place from zero, and write it down | MVP, coach line on the bench |
| 3 | Loose ring screws scatter the group | MVP, lesson `loose-mount` |
| 4 | First shots after cleaning may print elsewhere | MVP, lesson `fouling` and a clean-bore button |
| 5 | Powder temperature changes muzzle speed; the STS table is 20 °C | MVP, lesson `powder-temp`. The speed change is approximate. |
| 6 | New ammo lot, check with three shots | MVP, lesson `ammo-lot` |
| 7 | Owner’s own range map | Placeholder row in `src/data/maps.ts`. Opens when photos arrive. |
| 8 | Competition mode: Ukrainian championship formats and US PRS-style stages | Roadmap |
| 9 | Natural point of aim drill | MVP, lesson `npa` |
| 10 | Mirage reading at 7× | MVP, lesson `mirage` |
| 11 | Bubble level, real brands; cant walks the hit sideways | MVP, Vortex 1 inch levels on the gear page |
| 12 | Ghost of the best group | MVP, overlay on the group card |
| 13 | Instructor mode: a real coach views sessions and leaves notes | Roadmap |
| 14 | Left-handed mode and colour-safe palettes | MVP. Left-handed bench was already in. Colour-safe palette is a setting. |
| 15 | Clip export of best groups | MVP saves a PNG of the group. MP4 and GIF stay roadmap. |
| 16 | Ammo savings counter from a real price per round | MVP, settings |
| 17 | Hunter-education lessons aligned to US states | Roadmap |

Story mission `turret-turns`, **Hocamın sıfırı**: the instructor zeroes the Saint at 50 m and slips both caps to 0. Later the elevation turret is turned to the stop and back to the first 0. Shots miss the paper. The cutaway shows the turn. Recovery is counting turns and clicks back from the stop. The turret notebook stores that number for the real rifle.

## US shooter pain points, December 2026

All 12 are approved. Quick pieces that fit the current bench are in this build. The rest stay later and keep the same visual system.

| # | Feature | This build |
| --- | --- | --- |
| 1 | Click-value first: onboarding teaches the player’s scope click value | MVP, step after safety |
| 2 | Turret direction trainer: UP and R move the hit toward the arrow | MVP, lesson `turret-dir` with a two-question drill |
| 3 | Anti-single-shot-chasing: warn after one shot; 3 shots to correct, 5 to confirm | MVP, bench warning. Groups and cold-bore lessons still block the dial. |
| 4 | DIY zero stop: O-ring under the turret cap (GUNS Magazine homemade zero-stop method), where the Whiskey3 cap allows it | MVP, lesson `zero-stop`. Homemade, not a factory part. |
| 5 | Witness marks: paint-pen line across ring and tube | MVP, lesson `witness` |
| 6 | Zero distance chooser: 36 / 50 / 100 / 200 yd and m, trajectories side by side | MVP, gear page |
| 7 | Yards and inches for US players; MOA versus IPHY | MVP. The units toggle was already in. The MOA / IPHY note is on settings and the gear page. |
| 8 | Running out of elevation travel, and why 20 MOA bases exist | MVP, lesson `travel` and a generic 20 MOA base on the gear page. The base is approximate. |
| 9 | Start at 25 m/yd to get on paper, then move out | MVP. Bore lesson is at 25 m. An unzeroed sandbox starts at 25 m when the map has that lane. |
| 10 | Next-day cold-bore confirmation of zero | MVP, lesson `cold-confirm` |
| 11 | Troubleshooting wizard: big groups / not on paper / zero shifts | MVP, academy decision tree |
| 12 | Real Cases mission series from forum problems, one new case a week | MVP pipeline: `src/data/cases.json`. A new week is a new row that points at a lesson. The first case is the lost turret turn. |

A weekly case is data only. Add a row to `src/data/cases.json` with the week, the forum problem in Turkish and English, and the lesson that teaches the fix. Do not rewrite the bench to add a case.

## Range realism, December 2026

| Feature | This build |
| --- | --- |
| Layered range audio: suppressed and bare muzzle, supersonic crack, delayed impact, bolt, brass, turret click, magnification ring, magazine, ambience, ear protection | MVP. Procedural Web Audio. Sources in `CREDITS.md`. |
| SFP versus FFP reticle, true subtension, BDC error off the calibrated power | MVP, lesson `focal-plane`. BDC holds follow the STS 100 m zero and are approximate. |
| Eye box, eye relief, parallax blur, glass tier, mirage, illuminated reticle, diopter | MVP, scope overlay and bench sliders |

## UI/UX rules

[`docs/ux-requirements.md`](docs/ux-requirements.md) is binding. Items marked MVP there are part of this build. Items marked roadmap stay later and keep the same visual system.

## Architecture rules

- Ballistics stay in `src/ballistics/`, with no UI imports.
- A shot is assembled in `src/game/rifle.ts` from solver impact + barrel + parallax + support + shooter.
- Lessons, targets, campaigns and equipment are data.
- New screens read the design tokens. They do not invent a second look.
