# Zero Book in Unreal Engine 5

What moves over: the ballistics, all gear and target data, the animals (bones, organs, wounds), the valley's shape and woods.
What does not: the three.js picture, the page and its menus. Those are built anew in Unreal.

## Bring it in

1. `npm run export:unreal` writes `unreal/Data/*.json`, the row structs, the drag tables and `unreal/Generated/`.
2. Copy `unreal/Plugins/ZeroBook` into the Unreal project's `Plugins` folder and build the project. It has to be a C++ project.
3. Import each `DT_*.json` as a DataTable. Its row type is `ZeroBook<Name>Row`: `DT_Rifles.json` takes `ZeroBookRiflesRow`.
4. Landscape, Import from File: `Valley_2017x2017.r16`. Scale and location stand in `Data/ValleyLandscape.json`. `ValleyWood_2017x2017.r8` is a mask for foliage.

## Axes and units

| | Zero Book | Unreal |
|---|---|---|
| Length | metres | centimetres |
| North / east / up | -z / +x / +y | +X / +Y / +Z |
| An animal's nose | +z | +X |
| Solver | x downrange, y up, z right | the same inside `ZeroBookBallistics.h`; the Blueprint node returns centimetres |

Columns name their own unit (`BarrelIn`, `WeightLb`, `RangeM`) where the maker's unit is kept. Locations, bones and radii are in centimetres.

A cell with no published figure holds zero and is named in the row's `Unknown` list. Never show that zero as a value.

## Checks

`e2e/unreal.sh` compiles the C++ solver and compares it with the TypeScript one at 21 points, a leaned rifle among them, up to 600 m (limit 0.02 cm).

Not checked: the plugin has not been compiled by Unreal and no table has been imported there yet.

## Rules without pictures

`src/ballistics`, `src/game` (rules), `src/data`, `src/hunt/anatomy.ts`, `src/hunt/senses.ts` and `src/hunt/stalk.ts` import no drawing code. Keep it so.
