/** What the server reads from its surroundings. Each mode says what it must have, so a half-set server does not start. */
export type Mode = "development" | "staging" | "production";
export interface Config {
  mode: Mode;
  db: string;
  origins: string[];
  host: string;
  port: number;
  admin: string;
  adminTotp: string;
  players: number;
  node: string;
  stopMs: number;
  trustProxy: boolean;
  /** Where the browser comes back to after Google or Apple, and the game's own address. */
  self: string;
  game: string;
  google: { id: string; secret: string } | null;
  apple: { id: string; team: string; keyId: string; key: string } | null;
  stripe: { key: string; hook: string; prices: Record<string, string>; api: string } | null;
  /** Books pretend money by itself, with no payment company. */
  pretend: boolean;
}

export function readConfig(env: Record<string, string | undefined>): Config {
  const mode = ({ test: "development", development: "development", staging: "staging", production: "production" } as Record<string, Mode>)[env.ZB_MODE ?? "development"];
  if (!mode) throw new Error("ZB_MODE is development, staging or production");
  const c: Config = {
    mode,
    db: env.ZB_DB ?? "zero-book.db",
    origins: (env.ZB_ORIGINS ?? "http://127.0.0.1:4173,zerobook://app").split(",").map((s) => s.trim()),
    host: env.HOST ?? "127.0.0.1",
    port: Number(env.PORT ?? 8787),
    admin: env.ZB_ADMIN ?? "",
    adminTotp: env.ZB_ADMIN_TOTP ?? "",
    players: Number(env.ZB_PLAYERS ?? 160),
    node: env.ZB_NODE ?? "",
    stopMs: Number(env.ZB_STOP_MS ?? 120000),
    trustProxy: env.ZB_TRUST_PROXY === "1",
    self: (env.ZB_SELF ?? "http://127.0.0.1:8787").replace(/\/$/, ""),
    game: env.ZB_GAME ?? "http://127.0.0.1:4173/",
    google: env.ZB_GOOGLE_ID && env.ZB_GOOGLE_SECRET ? { id: env.ZB_GOOGLE_ID, secret: env.ZB_GOOGLE_SECRET } : null,
    apple: env.ZB_APPLE_ID && env.ZB_APPLE_TEAM && env.ZB_APPLE_KEY_ID && env.ZB_APPLE_KEY ? { id: env.ZB_APPLE_ID, team: env.ZB_APPLE_TEAM, keyId: env.ZB_APPLE_KEY_ID, key: env.ZB_APPLE_KEY.replace(/\\n/g, "\n") } : null,
    stripe: env.ZB_STRIPE_KEY && env.ZB_STRIPE_HOOK ? { key: env.ZB_STRIPE_KEY, hook: env.ZB_STRIPE_HOOK, prices: Object.fromEntries((env.ZB_STRIPE_PRICES ?? "").split(",").flatMap((p) => (p.includes("=") ? [p.split("=") as [string, string]] : []))), api: env.ZB_STRIPE_API ?? "https://api.stripe.com" } : null,
    pretend: mode === "development" && env.ZB_MODE === "test",
  };
  // Real money needs the owner's word and a change here, not a changed key.
  if (c.stripe && !c.stripe.key.startsWith("sk_test_") && !c.stripe.key.startsWith("rk_test_")) throw new Error("only Stripe test keys are accepted");
  const bad = (why: string) => {
    throw new Error(`${mode}: ${why}`);
  };
  if (mode !== "development") {
    if (c.admin.length < 24) bad("ZB_ADMIN must be at least 24 characters");
    if (c.adminTotp.length < 16) bad("ZB_ADMIN_TOTP is missing (the second step for the owner's pages)");
    if (!env.ZB_ORIGINS || c.origins.some((o) => o.startsWith("http://"))) bad("ZB_ORIGINS must name https addresses");
    if (!c.self.startsWith("https://")) bad("ZB_SELF must be the server's https address");
    if (c.db.includes(mode === "staging" ? "production" : "staging")) bad("this database belongs to the other mode");
  }
  return c;
}
