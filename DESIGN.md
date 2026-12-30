# Zero Book — design system

Locked for the MVP. Every screen uses the tokens in `src/design/tokens.css`. Do not introduce new colours, type sizes, or spacing outside that file.

The owner-approved UI/UX rules live in [`docs/ux-requirements.md`](docs/ux-requirements.md). They are binding. If a screen and that list disagree, the list wins, and this file is updated to match.

## Feel

A club range on a warm afternoon, and a paper DOPE book you would actually take to the bench. Daylight, not a night HUD. Ink, kraft paper, walnut, olive drab, and one brass accent. The scope view stays clear: coaching lives in a side panel (desktop) or a sheet under the scope (phone).

## Colour

| Token | Hex | Use |
| --- | --- | --- |
| `--paper` | `#f3ead7` | Page and cards |
| `--paper-2` | `#e7dcc4` | Recessed panels, ruled lines |
| `--ink` | `#1c1914` | Primary text |
| `--ink-soft` | `#5c564c` | Secondary text |
| `--walnut` | `#3a2a1c` | Headers, scope housing |
| `--olive` | `#3d4f38` | Range structures, success |
| `--brass` | `#a67c3d` | Primary actions, focus |
| `--brass-deep` | `#7c5a28` | Pressed brass |
| `--marker` | `#b4332a` | Bullet holes, warnings |
| `--sky` | `#c5d0c4` | Daylight wash |
| `--hit` | `#1f4e79` | Group-centre marker (shape + colour) |
| `--paper-target` | `#f7f1e4` | Target face |

Hit markers are never colour-only: the latest shot is a filled hole with a ring, earlier shots are open holes, the group centre is a cross.

## Type

- Display: **Barlow Condensed** — titles, lesson names, tab labels.
- UI: **Source Sans 3** — body, buttons. Numbers use tabular figures.
- Hand: **Caveat** — instructor notes and range-card annotations only.

Minimum body size 16px. Turret readouts 20px+. Touch targets at least 44px.

## Space

4 / 8 / 12 / 16 / 24 / 32 / 48. Cards use 16px padding on phone, 24px on desktop. Corner radius 6px on paper, 999px only on turret knobs.

## Components

- **Page**: kraft background, walnut top bar, brass rule.
- **Card**: paper face, 1px `--paper-2` edge, no drop-shadow glow.
- **Button primary**: brass fill, ink text.
- **Button quiet**: paper fill, walnut border.
- **Instructor slip**: Caveat heading, Source Sans body, never overlays the scope.
- **Turret**: large +/− , hold to repeat, drag the drum, tap the number to type clicks, Undo.
- **Scope**: circular field, FFP hash reticle, paper target, real hole marks.

## Motion

Shot: 180ms hole appear. No long fades. Respect `prefers-reduced-motion`.

## Units

Default for this owner: metres, centimetres, MOA. Toggle: yards and inches, and MRAD. A MRAD scope always reports MRAD.

## Modes

Daylight is the default. Dark mode keeps the same walnut, brass and paper roles, with a darker ground so the scope stays readable. Large text raises the body size. Left-handed mode swaps the coach and turret columns.

## Range view

The lane is a lived-in club range, not an empty valley. Covered firing line, wooden benches, numbered lanes, target frames, steel on stands, distance boards, dirt berms, gravel, fences, a red range flag, wind socks, and grass that moves with the wind. Sandbags, an ammo can and a spotting scope sit on the bench. Lighting is a warm late morning with soft shadows and haze downrange.

`V` switches between the scope and a lane view from the bench. The scope stays the aiming view: the paper fills most of the glass, and the frame and berm stay visible around it. The reticle sits on top and coaching never covers it.

Maps are rows in `src/data/maps.ts`. The club range is the default. The Texas ranch is the second open map: dry grass, hard noon light, dust and a livelier wind. Other ranges stay on the roadmap and use the same table.

## Areas

One design system, four places. Train uses an olive rule. The range is the glass and the bench. Gear is a darker rack with a ballistic card that reads like a device. The logbook is a leather DOPE book with ruled pages. The player should know where they are without a new palette.

## Controls

Desktop first. Fire is a compact control with the Space hint, not a round mobile button. Hold to press, release to break. A short click still fires, as a poor shot. Lane, scope, distances and magnification sit in one bar under the glass.

The gear page keeps the same cards and type. It lists real equipment from `src/data/gear.json`. It does not introduce a second visual system.
