/** For the tests: holds what the server takes and gives against docs/openapi.json. */
import { readFileSync } from "node:fs";

interface Schema { $ref?: string; anyOf?: Schema[]; type?: string | string[]; items?: Schema; properties?: Record<string, Schema>; required?: string[] }
interface Operation { requestBody?: { content: Record<string, { schema: Schema }> }; responses: Record<string, { content?: Record<string, { schema: Schema }> }> }
export const SPEC = JSON.parse(readFileSync(new URL("../docs/openapi.json", import.meta.url), "utf8")) as { paths: Record<string, Record<string, Operation>>; components: { schemas: Record<string, Schema> } };

export const SPEC_CALLS = Object.entries(SPEC.paths).flatMap(([path, ops]) => Object.keys(ops).map((how) => `${how.toUpperCase()} ${path.slice(1).replace("{id}", ":")}`));

const kindOf = (v: unknown) => (v === null ? "null" : Array.isArray(v) ? "array" : Number.isInteger(v) ? "integer" : typeof v);

/** Where a value leaves its schema, or nothing. A field the schema does not name counts too, where it names any; not in what is sent, the server passes over those. */
export function misfit(v: unknown, s: Schema, at = "answer", spare = false): string | null {
  if (s.$ref) return misfit(v, SPEC.components.schemas[s.$ref.split("/").pop()!], at, spare);
  if (s.anyOf) return s.anyOf.some((o) => !misfit(v, o, at, spare)) ? null : `${at}: ${kindOf(v)}`;
  const kind = kindOf(v);
  const kinds = s.type === undefined ? null : [s.type].flat();
  if (kinds && !kinds.includes(kind) && !(kind === "integer" && kinds.includes("number"))) return `${at}: ${kind}, not ${kinds.join(" or ")}`;
  if (kind === "array" && s.items) for (const [i, x] of (v as unknown[]).entries()) {
    const bad = misfit(x, s.items, `${at}[${i}]`, spare);
    if (bad) return bad;
  }
  if (kind === "object" && s.properties) {
    const o = v as Record<string, unknown>;
    for (const n of s.required ?? []) if (o[n] === undefined) return `${at}.${n}: missing`;
    for (const [n, x] of Object.entries(o)) {
      const bad = s.properties[n] ? misfit(x, s.properties[n], `${at}.${n}`, spare) : spare ? null : `${at}.${n}: not in the specification`;
      if (bad) return bad;
    }
  }
  return null;
}

/** Throws when a call that went through is not as written down. */
export function checkCall(how: string, body: unknown, status: number, data: unknown): void {
  if (status !== 200) return;
  const [method, where] = how.split(" ");
  const path = where.split("?")[0];
  const op = (SPEC.paths[`/${path}`] ?? SPEC.paths[`/${path.split("/")[0]}/{id}`])?.[method.toLowerCase()];
  if (!op) throw new Error(`${how}: not in docs/openapi.json`);
  const schema = (o?: { content?: Record<string, { schema: Schema }> }) => o?.content?.["application/json"]?.schema;
  const takes = schema(op.requestBody), gives = schema(op.responses["200"]);
  const bad = (takes && body !== undefined ? misfit(body, takes, "body", true) : null) ?? (gives ? misfit(data, gives) : null);
  if (bad) throw new Error(`${how}: ${bad}`);
}
