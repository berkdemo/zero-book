// docs/openapi.json in, src/net/api.gen.ts out.   npm run api:types
import { readFileSync, writeFileSync } from "node:fs";

/** A JSON schema as a TypeScript type. */
function typeOf(s) {
  if (s.$ref) return s.$ref.split("/").pop();
  if (s.anyOf) return s.anyOf.map(typeOf).join(" | ");
  const kinds = [s.type ?? "any"].flat();
  return kinds.map((k) => {
    if (k === "any") return "unknown";
    if (k === "null") return "null";
    if (k === "integer") return "number";
    if (k === "array") return `${/[ |]/.test(typeOf(s.items)) ? `(${typeOf(s.items)})` : typeOf(s.items)}[]`;
    if (k !== "object") return k;
    const fields = Object.entries(s.properties ?? {});
    return fields.length ? `{ ${fields.map(([n, v]) => `${n}${s.required?.includes(n) ? "" : "?"}: ${typeOf(v)}`).join("; ")} }` : "object";
  }).join(" | ");
}

/** @param {any} spec @returns {string} */
export function makeTypes(spec) {
  const json = (o) => o?.content?.["application/json"]?.schema;
  const named = Object.entries(spec.components.schemas).map(([n, s]) => `export type ${n} = ${typeOf(s)};`);
  const calls = Object.entries(spec.paths).flatMap(([path, ops]) => Object.entries(ops).map(([how, op]) => {
    const body = json(op.requestBody), answer = json(op.responses["200"]);
    return `  "${how.toUpperCase()} ${path.slice(1).replace(/\{\w+\}/g, ":")}": { body: ${body ? typeOf(body) : "undefined"}; answer: ${answer ? typeOf(answer) : "never"} };`;
  }));
  return `// Made by scripts/api-types.mjs out of docs/openapi.json. Change that file, then: npm run api:types\n\n${named.join("\n")}\n\n/** Every call of the server. ":" stands for one word of the path. */\nexport interface Calls {\n${calls.join("\n")}\n}\n`;
}

if (process.argv[1]?.endsWith("api-types.mjs")) {
  const at = (p) => new URL(`../${p}`, import.meta.url);
  writeFileSync(at("src/net/api.gen.ts"), makeTypes(JSON.parse(readFileSync(at("docs/openapi.json"), "utf8"))));
}
