/** The game's side of the server. With no VITE_ZB_API at build time there is no server, and nothing here is ever called. */
import type { SavedState } from "../data/schema";
import type { Calls } from "./api.gen";

// The dev server alone also takes ?api=…, for the browser check.
const BASE = ((import.meta.env.DEV && new URLSearchParams(location.search).get("api")) || (import.meta.env.VITE_ZB_API as string | undefined) || "").replace(/\/$/, "");
const KEY = "zerobook.account";

export interface Account {
  id: string;
  token: string;
  /** The save this device last agreed on with the server. */
  rev: number;
  /** The player allowed play counts and error reports. */
  counts: boolean;
  /** Send the save by itself after changes. */
  auto?: boolean;
  /** Mark of the last save sent, until the server's answer has come. */
  sent?: string;
  /** Who this is for the server's tables. */
  name?: string;
  /** From the profile, if given there. */
  country?: string | null;
}

export const online = (): boolean => BASE !== "";

/** Servers a match can run on: "Avrupa=https://eu.example,Amerika=https://us.example" at build time, or the one server. */
export const regions = (): { name: string; url: string }[] => {
  const list = ((import.meta.env.VITE_ZB_REGIONS as string | undefined) ?? "").split(",").flatMap((r) => {
    const [name, url] = r.split("=");
    return url ? [{ name: name.trim(), url: url.trim().replace(/\/$/, "") }] : [];
  });
  return list.length ? list : [{ name: "", url: BASE }];
};

export function account(): Account | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") as Account | null;
  } catch {
    return null;
  }
}

export function keepAccount(a: Account | null): void {
  if (a) localStorage.setItem(KEY, JSON.stringify(a));
  else localStorage.removeItem(KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, why: string) {
    super(why);
    this.status = status;
  }
}

const pack = async (text: string): Promise<Blob> => new Response(new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"))).blob();

type Written<K, M extends string> = K extends `${M} ${infer P}` ? (P extends `${infer H}/:` ? `${H}/${string}` : P) : never;
/** The paths that go with a method, as docs/openapi.json has them. */
export type PathOf<M extends string> = Written<keyof Calls, M>;
type Key<M extends string, P extends string> = `${M} ${P}` extends keyof Calls ? `${M} ${P}` : P extends `${infer H}/${string}` ? Extract<`${M} ${H}/:`, keyof Calls> : never;
export type BodyOf<M extends string, P extends string> = Calls[Key<M, P>]["body"];
export type AnswerOf<M extends string, P extends string> = Calls[Key<M, P>]["answer"];

export async function api<M extends "GET" | "POST" | "PUT" | "PATCH" | "DELETE", P extends PathOf<M>>(method: M, path: P, body?: BodyOf<M, P>, more: { keepalive?: boolean } = {}): Promise<AnswerOf<M, P>> {
  const token = account()?.token;
  const text = body === undefined ? undefined : JSON.stringify(body);
  const packed = text && text.length > 4000 && "CompressionStream" in window ? await pack(text) : null;
  // The same key for both tries, so a lost answer does not do the work twice.
  const key = method === "GET" ? null : crypto.randomUUID();
  const ask = () =>
    fetch(`${BASE}/v1/${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(packed ? { "Content-Encoding": "gzip" } : {}), ...(key && token ? { "Idempotency-Key": key } : {}) },
      body: packed ?? text, keepalive: more.keepalive, signal: AbortSignal.timeout(10000),
    });
  const r = await ask().catch((e: unknown) => {
    if (!key || !token || more.keepalive) throw e;
    return ask();
  });
  const data = (await r.json().catch(() => ({}))) as AnswerOf<M, P> & { error?: string };
  if (!r.ok) throw new ApiError(r.status, data.error ?? "server");
  return data;
}

/** Counts what was done, only with the player's yes. Losing one is fine. */
export function note(name: string, detail = ""): void {
  if (online() && account()?.counts) void api("POST", "events", { events: [{ name, detail }] }).catch(() => {});
}

let reported = 0;
export function watchErrors(version: string, gpu: () => string): void {
  if (!online()) return;
  const send = (message: string, stack = "") => {
    if (!account()?.counts || ++reported > 5) return;
    void api("POST", "errors", { message: message || "?", stack, version, gpu: gpu() }).catch(() => {});
  };
  window.addEventListener("error", (e) => send(e.message, (e.error as Error | undefined)?.stack));
  window.addEventListener("unhandledrejection", (e) => send(String((e.reason as Error | undefined)?.message ?? e.reason), (e.reason as Error | undefined)?.stack));
}

/** A short mark of a text, to know our own save again. */
export function markOf(text: string): string {
  let [a, b] = [5381, 52711];
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a, 33) ^ text.charCodeAt(i);
    b = Math.imul(b, 31) ^ text.charCodeAt(i);
  }
  return `${text.length}.${a >>> 0}.${b >>> 0}`;
}

export async function sendSave(state: SavedState, more: { keepalive?: boolean } = {}): Promise<void> {
  const a = account();
  if (!a) return;
  const put = async (rev: number) => {
    keepAccount({ ...account()!, sent: markOf(JSON.stringify(state)) });
    const got = await api("PUT", "save", { rev, save: state }, more);
    keepAccount({ ...account()!, rev: got.rev, sent: undefined });
  };
  await put(a.rev).catch(async (e: unknown) => {
    if (!(e instanceof ApiError) || e.message !== "newer save" || !a.sent) throw e;
    // The newer one may be our own: sent as the page closed, and the answer never read.
    const there = await api("GET", "save");
    if (!there.body || markOf(there.body) !== a.sent) throw e;
    await put(there.rev);
  });
}

export async function fetchSave(): Promise<{ text: string; rev: number } | null> {
  const { rev, body } = await api("GET", "save");
  return body ? { text: body, rev } : null;
}

export async function sendScore(board: string, shots: { xM: number; yM: number; atS: number }[], diameterIn: number, helped: boolean): Promise<void> {
  if (online() && account()) await api("POST", "scores", { board, diameterIn, helped, shots: shots.map(({ xM, yM, atS }) => ({ xM, yM, atS })) });
}
