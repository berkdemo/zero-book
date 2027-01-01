# Zero Book in Unreal Engine 5

What moves over: the ballistics, all gear and target data, the animals (bones, organs, wounds), the valley's shape and woods, the other ranges (land, what stands on them, air, sound mix), stages and materials.
What does not: the three.js picture, the page and its menus. Those are built anew in Unreal.

## Open the project

`unreal/ZeroBook.uproject` is a C++ project with the plugin already in it. On a Mac it needs Xcode, opened once so that it finishes setting itself up. Double-click the file; when Unreal asks to rebuild the missing modules, say yes. If that fails, open the project from Xcode or read `unreal/Saved/Logs`. Built and opened with Unreal 5.9 and Xcode 27.3 on an Apple Silicon Mac, 1 January 2027.

## Bring it in

1. `npm run export:unreal` writes `unreal/Data/*.json`, the row structs, the drag tables and `unreal/Generated/`.
2. For another project, copy `unreal/Plugins/ZeroBook` into its `Plugins` folder and build it. It has to be a C++ project.
3. The tables stand ready in `/Game/ZeroBook/Tables`. After a new export, build the project, close the editor and bring them in again from the repository root:
   `"/Users/Shared/Epic Games/UE_5.9/Engine/Binaries/Mac/UnrealEditor-Cmd" "$PWD/unreal/ZeroBook.uproject" -run=pythonscript -script="$PWD/unreal/Scripts/import_tables.py" -EnablePlugins=PythonScriptPlugin`
   The script reads every table back, compares it with its file and fails on any difference. By hand: import `DT_*.json` as a DataTable with the row type `ZeroBook<Name>Row`.
4. Landscape, Import from File: `Valley_2017x2017.r16`. Scale and location stand in `Data/ValleyLandscape.json`. `ValleyWood_2017x2017.r8` is a mask for foliage.

### Building a range from the tables

| Table | What to do with it |
|---|---|
| `DT_RangeMaps` | One level per row. `ToSun` aims the directional light at noon; distances, altitude and temperatures feed the solver. |
| `DT_Lands` | Foliage types and their share, tints as linear colours, hill height and ridge trees. Model names are the files of `scripts/range-assets.json`. |
| `DT_RangeGrounds` | Everything set by hand round the firing line. `Kind` names the Blueprint to place; a plot starts at its near left corner and grows to +X and +Y. Heights come from the landscape. |
| `DT_Surfaces` | One master material with base colour, roughness, metalness and wear; each row is an instance. |
| `DT_Ambience` | Mix per range and hour: volume and pitch of the birds, wind, its low-pass, crickets. |
| `DT_Stages` | Targets in firing order with distance, position, shots, wind and clock. |
| `DT_RifleShapes` | Schematic solids, muzzle at the origin, butt toward -X. Lengths are the maker's; a length of zero named in `Unknown` was never published. |

The light of an hour and the blend between two hours are in `src/render/range3d.ts` (`DAY`, `mixLight`): sun angle, colour, power, exposure, air. In Unreal that is a curve on the directional light, sky light and height fog.

Still drawn by code alone, so to be built anew: shape of the shared terrain (`landHeight` in `src/render/rangeEnv.ts`, a pure function that can be sampled like the valley's), the far ridges (`hills.ts`), grime and wear shaders.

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

`unreal/Scripts/import_tables.py` imports all 32 tables and holds each value against its file.

An inner list becomes a struct with `Items` (`DT_Threads.Pairs`): Unreal allows no list inside a list.

Not done yet: the landscape, the levels and everything that is drawn.

## Rules without pictures

`src/ballistics`, `src/game` (rules), `src/data`, `src/hunt/anatomy.ts`, `src/hunt/senses.ts` and `src/hunt/stalk.ts` import no drawing code. Keep it so.
