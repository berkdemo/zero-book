/** The game's side of the server. With no VITE_ZB_API at build time there is no server, and nothing here is ever called. */
import type { SavedState } from "../data/schema";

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

export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = account()?.token;
  const r = await fetch(`${BASE}/v1/${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  const data = (await r.json().catch(() => ({}))) as T & { error?: string };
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

export async function sendSave(state: SavedState): Promise<void> {
  const a = account();
  if (!a) return;
  const { rev } = await api<{ rev: number }>("PUT", "save", { rev: a.rev, save: state });
  keepAccount({ ...a, rev });
}

export async function fetchSave(): Promise<{ text: string; rev: number } | null> {
  const { rev, body } = await api<{ rev: number; body: string | null }>("GET", "save");
  return body ? { text: body, rev } : null;
}

export async function sendScore(board: string, shots: { xM: number; yM: number; atS: number }[], diameterIn: number): Promise<void> {
  if (online() && account()) await api("POST", "scores", { board, diameterIn, shots: shots.map(({ xM, yM, atS }) => ({ xM, yM, atS })) });
}
