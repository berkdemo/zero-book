# Credits

## Sound

The recordings are CC0 (public domain) from freesound.org. `npm run assets` downloads them; the app cuts the pieces it needs at load. Author names are given as thanks, not because the licence asks for it.

| Used for | Recording | Author |
| --- | --- | --- |
| Own rifle, bare muzzle | [AR15 rifle shot](https://freesound.org/s/427596/) `ar15_close.mp3` | michorvath |
| .223 on other lanes | [AR15 rifle shot from 50 yards away](https://freesound.org/s/427597/) `ar15_50yd.mp3` | michorvath |
| Own rifle, suppressed thump | [Assault rifle suppressor gunshot](https://freesound.org/s/539141/) `rifle_suppressed.mp3` | SubwaySandwitch420 |
| Supersonic crack | [Bullet Crack](https://freesound.org/s/386854/) `bullet_crack.mp3` | morganpurkis |
| .308 | [308. calliber gun shots](https://freesound.org/s/764954/) `rifle_308.mp3` | Christian.Combrinck |
| .22 LR | [A ruger 10/22LR rifle being shot further away](https://freesound.org/s/723532/) `rifle_22.mp3` | serøutōnin--deprivəd |
| 9 mm | [9mm pistol shot](https://freesound.org/s/427592/) `pistol_9mm.mp3` | michorvath |
| 12 gauge | [Mossberg 500A - 1 shot and pump](https://freesound.org/s/159710/) `shotgun_12ga.mp3` | AnthonyChan0 |
| Bolt carrier | [AR15 Various Sounds](https://freesound.org/s/263513/) `ar15_action.mp3` | wadaltmon |
| Magazine and charging handle | [An M16 Rifle being reloaded while empty](https://freesound.org/s/725397/) `rifle_reload.mp3` | serøutōnin--deprivəd |
| Brass | [Brass bullet shell casing drop onto concrete](https://freesound.org/s/210102/) `brass_drop.mp3` | GrayJoy |
| Steel | [Metal Plate Hit 5](https://freesound.org/s/784156/) `steel_plate.mp3`, [Metal Ping 192kHz 3](https://freesound.org/s/219026/) `steel_ping.mp3` | loganzsound, JarredGibb |
| Paper on its backer | [Cardboard_Small Impact_03](https://freesound.org/s/488000/) `cardboard_hit.mp3` | BenDrain |
| Dirt | [Single Rock hit Dirt](https://freesound.org/s/319222/) `dirt_hit.mp3` | worthahep88 |
| Steps | [Footsteps outdoors gravel](https://freesound.org/s/505831/) `steps_gravel.mp3` | jedg |
| People talking (Ukrainian) | [Ukrainian people chatting](https://freesound.org/s/424975/) `chatter.mp3` | dersinnsspace |
| Wind | [Open_field_winds_summer_ambience](https://freesound.org/s/523374/) `wind_field.mp3` | nickmaysoundmusic |
| Birds | [Meadow in summer 1](https://freesound.org/s/729234/) `meadow_birds.mp3` | fi2lcallpeace |

The next ones come out of the npm package [game-sound-effects 0.2.6](https://www.npmjs.com/package/game-sound-effects), which collects CC0 sounds and says so in its licence note. It names the packs, not every single author.

| Used for | File here | Pack |
| --- | --- | --- |
| Turret detent | `click_metal.mp3` | Kenney, RPG Audio |
| Clothes when the position changes | `cloth1.mp3` `cloth2.mp3` `cloth3.mp3` `cloth4.mp3` | Kenney, RPG Audio |
| Rifle put on the bench | `wood_set.mp3` | Kenney, Impact Sounds |
| Steps in snow | `step_snow0.mp3` `step_snow1.mp3` `step_snow2.mp3` `step_snow3.mp3` `step_snow4.mp3` | Kenney, Impact Sounds |
| Buttons in the menus, end of a lesson | `ui_click.mp3` `ui_done.mp3` | Kenney, Interface Sounds |
| Rain | `rain.mp3` | OpenGameArt, CC0 |
| Chains of the steel plate | `chain.mp3` | OpenGameArt, CC0 |

The zoom ring, the start signal and the field and roof reflections are generated in the browser. There is no synthetic voice on the range: the voice coach is off until it is switched on in Settings.

## Range

Ground, dirt, gravel, plank and hessian textures, the worn grass (Forrest Ground 01), and the noon, morning and evening skies (Kloofendal partly cloudy, Qwantani late afternoon, Qwantani sunset, all pure sky) are CC0 assets from Poly Haven. The meadow floor also uses the ambientCG Grass004 lawn photo, CC0. Grass, shrubs, boulders and trees are CC0 models from tevy.dev, as is the bench carbine (assault rifle, full-detail LOD0). Scope, suppressor, and bipod shapes on that carbine are original geometry for this trainer.

`scripts/range-assets.json` lists the source address and hash of every file.

## Marks

Brand names identify the owner’s equipment in this private trainer. They are not an endorsement, and trademark licensing needs a review before any US commercial launch.

## People

| Used for | Source | Licence |
| --- | --- | --- |
| Shooter, neighbours, range officer (`people/*.glb`: Male_Adult_05, 07, 14, 17, Delivery_Male_01) and their idle, talk and walk clips (`people/moves.glb`) | [Microsoft Rocketbox Avatar Library](https://github.com/microsoft/Microsoft-Rocketbox), web conversion by [ch-bas/rocketbox-threejs](https://ch-bas.github.io/rocketbox-threejs/) | MIT, Copyright (c) 2020 Microsoft. The notice ships next to the models as `people/LICENSE-ROCKETBOX.md`. |

Caps, ear protection and glasses are modelled in `src/render/people.ts`. The firing pose, breathing, recoil and
trigger finger are computed there from points on the rifle; no firing animation was downloaded.

## Range props

Pickup, SUV, estate car, cooler, ammo can, duffel bag, tripod, picnic table, bin, folding chair, cone, crate and
tackle box (`props/*.glb`) come from [tevy.dev](https://tevy.dev/models), CC0. Spotting scopes, rifle cases, brass,
stools, mats and shade cloths are modelled in `src/render/rangeLife.ts` and `src/render/rangeEnv.ts`.

Tool shed (`props/tool-shed.glb`) and heather, wildflowers, moss, clover, red oat grass and male fern
(`models/*.glb`): tevy.dev, CC0. The clubhouse, rack, mats, drains, lamps, duckboards, snow tracks and the trees on the far
ridges are modelled in `src/render/grounds.ts` and `src/render/hills.ts`.

Norway spruce, young spruce, European beech, snowy spruce and pine, snowy boulder, saguaro, prickly pear, barrel cactus,
agave, thornbush, thatching grass, bracken, fallen log and tree stump (`models/*.glb`): tevy.dev, CC0. The pictures of the
ranges in `public/range/maps` are taken in the game.
