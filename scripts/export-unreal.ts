/**
 * Writes the game's data for Unreal Engine 5: one JSON table per kind, each row with a "Name", ready to import as a DataTable.
 * Lengths in centimetres, angles in degrees, Unreal axes (X forward, Y right, Z up). Run: npm run export:unreal
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { BUILDS, type Bone } from "../src/hunt/anatomy";
import { WOUNDS } from "../src/hunt/senses";
import { STANDS, VALLEY, valleyHeight, VALLEY_TARGETS, woodAt } from "../src/data/valley";
import { AMMO_CATALOG } from "../src/data/defaults";
import { DRILLS, PISTOL_AMMO, PISTOL_SIGHTS, PISTOLS } from "../src/data/pistols";
import { NIGHT_DEVICES } from "../src/data/night";
import { TARGETS } from "../src/data/targets";
import { impactFromZero } from "../src/ballistics/solver";
import { G1, G7 } from "../src/ballistics/dragTables";
import { ambienceOf } from "../src/data/ambience";
import { GEAR } from "../src/data/gear";
import { GROUNDS, type Plot } from "../src/data/grounds";
import { LANDS } from "../src/data/lands";
import { RANGE_MAPS } from "../src/data/maps";
import { rifleShape } from "../src/data/rifleShape";
import { STAGES } from "../src/data/stages";
import { SURFACES } from "../src/data/surfaces";
import gear from "../src/data/gear.json";
import sources from "../src/data/gear-sources.json";

const OUT = "unreal/Data";
mkdirSync(OUT, { recursive: true });
type Row = Record<string, unknown>;
const written: string[] = [];
const cap = (k: string) => k[0].toUpperCase() + k.slice(1);
type Shape = { kind: "double" | "bool" | "FString" | "empty" } | { kind: "list"; of: Shape } | { kind: "struct"; fields: Map<string, Shape> };
const isPair = (v: unknown): v is [number, number] => Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === "number");
/** Unreal matches columns by property name, so every key starts with a capital. Lists of number pairs become 2D points. */
/** Names such as ".308 Win" cannot be C++ members. Such a table becomes a list of keys and values. */
const isName = (k: string) => /^[A-Za-z]\w*$/.test(k);
const listed = (v: object) => Object.entries(v).filter(([, x]) => x !== null && x !== undefined).map(([Key, x]) => ({ Key, Value: shape(x) }));
/** Unreal allows no list inside a list, so an inner list becomes a struct that holds it. */
const shape = (v: unknown): unknown =>
  Array.isArray(v) ? v.map((x) => (isPair(x) ? { X: x[0], Y: x[1] } : Array.isArray(x) ? { Items: shape(x) } : shape(x))) : v && typeof v === "object" ? !Object.keys(v).every(isName) ? listed(v) : Object.fromEntries(Object.entries(v).map(([k, x]) => [cap(k), shape(x)])) : v;
function typeOf(v: unknown): Shape {
  if (v === null || v === undefined) return { kind: "empty" };
  if (typeof v === "number") return { kind: "double" };
  if (typeof v === "boolean") return { kind: "bool" };
  if (typeof v === "string") return { kind: "FString" };
  if (Array.isArray(v)) return { kind: "list", of: v.map(typeOf).reduce(merge, { kind: "empty" }) };
  return { kind: "struct", fields: new Map(Object.entries(v as Row).map(([k, x]) => [k, typeOf(x)])) };
}
function merge(a: Shape, b: Shape): Shape {
  if (a.kind === "empty") return b;
  if (b.kind === "empty") return a;
  if (a.kind === "list" && b.kind === "list") return { kind: "list", of: merge(a.of, b.of) };
  if (a.kind === "struct" && b.kind === "struct") {
    const fields = new Map(a.fields);
    for (const [k, s] of b.fields) fields.set(k, fields.has(k) ? merge(fields.get(k)!, s) : s);
    return { kind: "struct", fields };
  }
  if (a.kind !== b.kind) throw new Error(`one column holds both ${a.kind} and ${b.kind}`);
  return a;
}
const EMPTY: Record<string, unknown> = { double: 0, bool: false, FString: "", empty: "" };
/** Every row gets every column. What the source leaves open is zero here and named in Unknown. */
function fill(v: unknown, s: Shape, path: string, unknown: string[]): unknown {
  if (s.kind === "list") return Array.isArray(v) ? v.map((x) => fill(x, s.of, path, unknown)) : [];
  if (s.kind === "struct") {
    if (v === null || v === undefined) unknown.push(path);
    return Object.fromEntries([...s.fields].map(([k, f]) => [k, fill((v as Row | undefined)?.[k], f, v ? (path ? `${path}.${k}` : k) : "", v ? unknown : [])]));
  }
  if (v === null || v === undefined) {
    if (s.kind === "double") unknown.push(path);
    return EMPTY[s.kind];
  }
  return v;
}
const structs: string[] = [];
const known = new Map<string, string>();
function cpp(s: Shape, name: string): string {
  if (s.kind === "empty") return "FString";
  if (s.kind === "list") return `TArray<${cpp(s.of, name)}>`;
  if (s.kind !== "struct") return s.kind;
  const keys = [...s.fields.keys()].sort().join();
  if (keys === "X,Y,Z") return "FVector";
  if (keys === "X,Y") return "FVector2D";
  if (keys === "B,G,R") return "FLinearColor";
  if (keys === "En,Tr") return "FZeroBookText";
  const body = fieldsOf(s, name);
  const same = known.get(body);
  if (same) return same;
  known.set(body, `F${name}`);
  structs.push(`USTRUCT(BlueprintType)\nstruct F${name}\n{\n\tGENERATED_BODY()\n\n${body}};\n`);
  return `F${name}`;
}
/** Unreal reports an error at every start for a plain member without a first value. */
const START: Record<string, string> = { double: " = 0.0", bool: " = false", FVector: " = FVector::ZeroVector", FVector2D: " = FVector2D::ZeroVector", FLinearColor: " = FLinearColor::Black" };
const fieldsOf = (s: Shape & { kind: "struct" }, name: string): string =>
  [...s.fields].map(([k, f]) => {
    if (!isName(k)) throw new Error(`${name}: "${k}" is no C++ name`);
    const type = cpp(f, name + k);
    return `\tUPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")\n\t${type} ${k}${START[type] ?? ""};\n`;
  }).join("\n");

function table(name: string, rows: Row[]): void {
  const names = new Set<string>();
  const plain = rows.map((r) => {
    const { id, name: Title, ...rest } = r;
    return { Name: id, ...(Title !== undefined ? { Title: shape(Title) } : {}), ...(shape(rest) as Row) } as Row;
  });
  const first = Object.fromEntries((plain.map((r) => typeOf(Object.fromEntries(Object.entries(r).filter(([k]) => k !== "Name")) as Row)).reduce(merge) as Shape & { kind: "struct" }).fields) as Record<string, Shape>;
  const columns: Shape & { kind: "struct" } = { kind: "struct", fields: new Map(Object.entries(first)) };
  const out = plain.map(({ Name, ...r }) => {
    if (typeof Name !== "string" || names.has(Name)) throw new Error(`${name}: bad or repeated id ${String(Name)}`);
    names.add(Name);
    const Unknown: string[] = [];
    return { Name, ...(fill(r, columns, "", Unknown) as Row), Unknown };
  });
  columns.fields.set("Unknown", { kind: "list", of: { kind: "FString" } });
  const struct = `ZeroBook${name.slice(3)}Row`;
  const body = fieldsOf(columns, struct);
  structs.push(`/** ${name}.json */\nUSTRUCT(BlueprintType)\nstruct F${struct} : public FTableRowBase\n{\n\tGENERATED_BODY()\n\n${body}};\n`);
  writeFileSync(`${OUT}/${name}.json`, `${JSON.stringify(out, null, 1)}\n`);
  written.push(`${name} ${out.length}`);
}
const cm = (m: number) => Math.round(m * 10000) / 100;
/** Ours: x east, y up, z south. Unreal: X north, Y east, Z up. */
const place = (x: number, y: number, z: number) => ({ X: cm(-z), Y: cm(x), Z: cm(y) });
/** Animal frame: z to the nose becomes X forward. */
const bone = (b: Bone) => ({ From: { X: cm(b.a[2]), Y: cm(b.a[0]), Z: cm(b.a[1]) }, To: { X: cm(b.b[2]), Y: cm(b.b[0]), Z: cm(b.b[1]) }, RadiusFrom: cm(b.r[0]), RadiusTo: cm(b.r[1]), Flat: b.flat ?? 1 });

for (const [kind, rows] of Object.entries(gear as unknown as Record<string, unknown>)) if (Array.isArray(rows)) table(`DT_${cap(kind)}`, rows as Row[]);
table("DT_RifleAmmo", AMMO_CATALOG as unknown as Row[]);
table("DT_Pistols", PISTOLS as unknown as Row[]);
table("DT_PistolAmmo", PISTOL_AMMO as unknown as Row[]);
table("DT_PistolSights", PISTOL_SIGHTS as unknown as Row[]);
table("DT_PistolDrills", DRILLS as unknown as Row[]);
table("DT_NightDevices", NIGHT_DEVICES as unknown as Row[]);
table("DT_Targets", TARGETS as unknown as Row[]);
table("DT_Animals", Object.entries(BUILDS).map(([id, b]) => ({ id, name: b.name, shoulderHeightCm: cm(b.tall), runCmS: cm(b.run), coat: b.coat, bones: b.bones.map(bone), antlers: b.antlers.map(bone), organs: b.organs.map((o) => ({ zone: o.zone, ...bone(o) })) })));
table("DT_Wounds", Object.entries(WOUNDS).map(([id, w]) => ({ id, ...w })));
table("DT_ValleyStands", STANDS.map((s) => ({ id: s.id, name: s.name, position: s.position, location: place(s.x, valleyHeight(s.x, s.z), s.z) })));
table("DT_ValleyTargets", VALLEY_TARGETS.map((t) => ({ id: t.id, stand: t.stand, kind: t.kind, rangeM: t.rangeM, slopeDeg: t.slopeDeg, location: place(t.x, valleyHeight(t.x, t.z), t.z) })));
/** Ranges. X runs from the bench to the targets, Y to the right of the shooter, Z up; the player's bench stands at the origin. */
const LANE_M = 3.2;
const linear = ([R, G, B]: readonly number[]) => ({ R, G, B });
const colorOf = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  return linear([c(n >> 16), c((n >> 8) & 255), c(n & 255)].map((v) => Math.round(v * 1e5) / 1e5));
};
table("DT_RangeMaps", RANGE_MAPS.map(({ sunPosition: [x, y, z], sun, sky, fog, hemiSky, hemiGround, fogNear, fogFar, temperatureC: [morning, midday, evening], ...m }) => ({
  ...m, sunColor: colorOf(sun), skyColor: colorOf(sky), fogColor: colorOf(fog), hemiSkyColor: colorOf(hemiSky), hemiGroundColor: colorOf(hemiGround), fogNearCm: cm(fogNear), fogFarCm: cm(fogFar),
  // The direction towards the sun at noon, as a length-free vector.
  toSun: place(x / 100, y / 100, z / 100), temperatureMorningC: morning, temperatureMiddayC: midday, temperatureEveningC: evening,
})));
table("DT_Surfaces", Object.entries(SURFACES).map(([id, { color, ...s }]) => ({ id, baseColor: colorOf(color), ...s })));
table("DT_Lands", Object.entries(LANDS).map(([id, { trees, sizes, tint, tones, lawn, worn, hills, ridge, boulders, laneTint, patch, tuft, more, lanes, ...l }]) => ({
  id, ...l, patch: patch ?? "", tuft: tuft ?? "", lanes,
  trees: trees.map((model, i) => ({ model, size: sizes[i] })), boulders, tintGreen: linear(tint[0]), tintStraw: linear(tint[1]),
  tones: Object.entries(tones ?? {}).map(([model, rgb]) => ({ model, color: linear(rgb) })), lawn: linear(lawn), worn: linear(worn), laneTint: colorOf(laneTint),
  hillWoods: colorOf(hills[0]), hillMeadow: colorOf(hills[1]), hillHeight: hills[2], ridgeDensity: ridge[0], ridgeConifers: ridge[1], ridgeTreeCm: cm(ridge[2]),
  more: more.map(({ from, to, ...m }) => ({ ...m, fromCm: cm(from), toCm: cm(to) })),
})));
/** One row per thing that stands on a range. Yaw is clockwise from above, as in Unreal. */
const plotOf = ([x0, x1, z0, z1]: Plot) => ({ location: place(x0, 0, z1), sizeXCm: cm(z1 - z0), sizeYCm: cm(x1 - x0) });
table("DT_RangeGrounds", Object.entries(GROUNDS).flatMap(([map, g]) => {
  const rows: Row[] = [];
  const add = (kind: string, row: Row) => rows.push({ id: `${map}_${kind}_${rows.filter((r) => r.kind === kind).length + 1}`, map, kind, yawDeg: 0, sizeXCm: 0, sizeYCm: 0, ...row });
  for (const lane of g.benches) add("bench", { location: place(lane * LANE_M, 0, 0), plate: lane + 3 });
  for (const x of g.posts ?? []) add("post", { location: place(x, 0, 0) });
  for (const x of g.mats ?? []) add("mat", { location: place(x, 0, 0) });
  for (const kind of ["shed", "rack", "spares"] as const) if (g[kind]) add(kind, { location: place(g[kind].x, 0, g[kind].z), yawDeg: -g[kind].turnDeg });
  if (g.clubhouse) add("clubhouse", { location: place(g.clubhouse.x, 0, g.clubhouse.z), sizeXCm: cm(g.clubhouse.d), sizeYCm: cm(g.clubhouse.w) });
  for (const [x0, z0, x1, z1] of g.drains ?? []) add("drain", { points: [place(x0, 0, z0), place(x1, 0, z1)] });
  for (const line of g.duckboards ?? []) add("duckboards", { points: line.map(([x, z]) => place(x, 0, z)) });
  for (const t of g.tracks ?? []) add(`track_${t.kind}`, { points: t.points.map(([x, z]) => place(x, 0, z)) });
  for (const [kind, plots] of [["gravel", g.gravel], ["bare", g.bare], ["open", g.open]] as const) for (const plot of plots ?? []) add(kind, plotOf(plot));
  return rows;
}));
table("DT_Ambience", RANGE_MAPS.filter((m) => m.status === "open").flatMap((m) => (["morning", "midday", "evening", "night"] as const).map((hour, i) => ({ id: `${m.id}_${hour}`, map: m.id, hour, ...ambienceOf(m.id, hour, "clear", m.temperatureC[i % 3]) }))));
table("DT_Stages", STAGES.map(({ calibers, oneRifle, basis, ...s }) => ({ ...s, calibers: calibers ?? [], oneRifle: oneRifle ?? false, basis: basis ?? { tr: "", en: "" } })));
table("DT_RifleShapes", GEAR.rifles.map((r) => {
  const s = rifleShape(r);
  return { id: r.id, lengthCm: s.lengthM === null ? null : cm(s.lengthM), barrelCm: cm(s.barrelM), solids: s.solids.map((b) => ({ part: b.part, surface: b.surface, round: b.round ?? false, center: { X: -cm((b.x[0] + b.x[1]) / 2), Y: 0, Z: cm((b.y[0] + b.y[1]) / 2) }, sizeXCm: cm(b.x[1] - b.x[0]), sizeYCm: cm(b.wide), sizeZCm: cm(b.y[1] - b.y[0]) })) };
}));
table("DT_Sources", Object.entries(sources).map(([id, s]) => ({ id, ...s })));

/** Answers the C++ solver has to match. */
const load = { muzzleVelocityMps: 940, bc: 0.243, dragModel: "G1" as const };
table("DT_SolverChecks", [50, 100, 200, 300, 400, 500, 600].flatMap((rangeM) => [[0, 0], [4, 0], [4, 6]].map(([cross, cantDeg]) => {
  const at = impactFromZero({ load, sightHeightM: 0.0685, zeroRangeM: 100, windMps: { x: 0, y: 0, z: cross }, cantRad: (cantDeg * Math.PI) / 180 }, rangeM);
  return { id: `STS55_${rangeM}m_${cross}ms${cantDeg ? `_${cantDeg}deg` : ""}`, rangeM, crosswindMps: cross, cantDeg, zeroM: 100, sightHeightCm: 6.85, dropCm: cm(at.yM), driftCm: cm(at.zM), timeS: at.timeS, speedMps: at.speedMps };
})));

/** The valley as a 16-bit height map, in a size Landscape takes. Columns run north (X), rows run east (Y), as Landscape reads them. */
const SIZE = 2017;
const span = VALLEY.east - VALLEY.west;
const at = (i: number, j: number): [number, number] => [VALLEY.west + (j / (SIZE - 1)) * span, VALLEY.south - (i / (SIZE - 1)) * span];
const heights = new Float32Array(SIZE * SIZE);
let low = Infinity;
let high = -Infinity;
for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) {
  const h = valleyHeight(...at(i, j));
  heights[j * SIZE + i] = h;
  low = Math.min(low, h);
  high = Math.max(high, h);
}
const raw = Buffer.alloc(SIZE * SIZE * 2);
heights.forEach((h, i) => raw.writeUInt16LE(Math.round(((h - low) / (high - low)) * 65535), i * 2));
mkdirSync("unreal/Generated", { recursive: true });
writeFileSync("unreal/Generated/Valley_2017x2017.r16", raw);
const wood = Buffer.alloc(SIZE * SIZE);
for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) wood[j * SIZE + i] = Math.round(woodAt(...at(i, j)) * 255);
writeFileSync("unreal/Generated/ValleyWood_2017x2017.r8", wood);
const landscape = { Size: SIZE, ScaleXY: (span * 100) / (SIZE - 1), ScaleZ: ((high - low) * 100) / 512, LocationX: -VALLEY.south * 100, LocationY: VALLEY.west * 100, LocationZ: ((low + high) / 2) * 100, LowM: low, HighM: high };
writeFileSync(`${OUT}/ValleyLandscape.json`, `${JSON.stringify(landscape, null, 1)}\n`);
const MODULE = "unreal/Plugins/ZeroBook/Source/ZeroBook/Public";
mkdirSync(MODULE, { recursive: true });
writeFileSync(`${MODULE}/ZeroBookRows.h`, `// Written by npm run export:unreal. Do not edit by hand.
#pragma once

#include "CoreMinimal.h"
#include "Engine/DataTable.h"
#include "ZeroBookRows.generated.h"

/** A line in both languages. */
USTRUCT(BlueprintType)
struct FZeroBookText
{
\tGENERATED_BODY()

\tUPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
\tFString Tr;

\tUPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Zero Book")
\tFString En;
};

${structs.join("\n")}`);
const drag = (name: string, rows: readonly (readonly [number, number])[]) => `inline constexpr DragRow ${name}[] = {\n${rows.map(([m, c]) => `\t{${m}, ${c}},`).join("\n")}\n};\n`;
writeFileSync(`${MODULE}/ZeroBookDrag.h`, `// Written by npm run export:unreal from src/ballistics/dragTables.ts. Do not edit by hand.
#pragma once

namespace ZeroBook
{
struct DragRow { double Mach; double Cd; };
${drag("G1", G1)}${drag("G7", G7)}} // namespace ZeroBook
`);
console.log(written.join(", "));
console.log(landscape);
