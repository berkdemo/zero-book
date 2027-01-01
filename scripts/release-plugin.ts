/** What only a finished build gets: a Content Security Policy, the notices of everything shipped, and a worker that knows its own version. */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";

const api = process.env.VITE_ZB_API ?? "";
const apiOrigin = api ? new URL(api).origin : "";

/** Everything comes from the app's own address. Wasm unpacks textures, blob: holds what the player picks and what the loaders unpack. */
export const POLICY = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self'",
  `connect-src 'self' data: blob:${apiOrigin ? ` ${apiOrigin} ${apiOrigin.replace(/^http/, "ws")}` : ""}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

/** Code and letters that travel with the app. Apache texts are the same for all, so one copy is enough. */
const SHIPPED: [name: string, line: string, file: string | null][] = [
  ["three.js", "MIT", "node_modules/three/LICENSE"],
  ["Barlow Condensed (@fontsource/barlow-condensed)", "SIL Open Font License 1.1", "node_modules/@fontsource/barlow-condensed/LICENSE"],
  ["Source Sans 3 (@fontsource/source-sans-3)", "SIL Open Font License 1.1", "node_modules/@fontsource/source-sans-3/LICENSE"],
  ["Caveat (@fontsource/caveat)", "SIL Open Font License 1.1", "node_modules/@fontsource/caveat/LICENSE"],
  ["meshoptimizer decoder, Copyright (C) 2016-2026 Arseny Kapoulkine", "MIT, the same terms as three.js above", null],
  ["ktx-parse and zstddec, Copyright (c) Don McCurdy", "MIT, the same terms as three.js above", null],
  ["Basis Universal transcoder, Copyright (C) 2019-2024 Binomial LLC", "Apache License 2.0", "scripts/APACHE-2.0.txt"],
  ["Microsoft Rocketbox avatars", "MIT", "public/__cursor/assets/range/people/LICENSE-ROCKETBOX.md"],
];

export function notices(): string {
  const parts = SHIPPED.map(([name, line, file]) => `${name}\n${line}\n${file && existsSync(file) ? `\n${readFileSync(file, "utf8").trim()}\n` : ""}`);
  return `Zero Book ships with the work of others.\nPictures, models and sounds of the range are listed in CREDITS.md; they are CC0 unless named here.\n\n${parts.join(`\n${"-".repeat(72)}\n\n`)}`;
}

export const release: Plugin = {
  name: "release",
  apply: (_, env) => env.command === "build" && !env.isSsrBuild,
  transformIndexHtml: {
    order: "post",
    handler: (html) => html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${POLICY}" />`),
  },
  writeBundle({ dir }, bundle) {
    if (!dir) return;
    writeFileSync(join(dir, "THIRD-PARTY.txt"), notices());
    const code = Object.keys(bundle).filter((f) => f !== "index.html").sort();
    const hash = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 12);
    const worker = join(dir, "sw.js");
    const small = code.filter((f) => /\.(js|css)$/.test(f) || /latin-(ext-)?\d+-normal.*\.woff2$/.test(f));
    writeFileSync(worker, readFileSync(worker, "utf8")
      .replace('"__VERSION__"', JSON.stringify(hash(code.join() + readFileSync(join(dir, "index.html"), "utf8"))))
      .replace('"__MEDIA__"', JSON.stringify(hash(readFileSync("scripts/range-assets.json", "utf8") + readdirSync("public/range", { recursive: true }).sort().join())))
      .replace('["__FILES__"]', JSON.stringify(small.map((f) => `./${f}`))));
  },
};
