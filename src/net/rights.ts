/** What this account may use, kept as a note the server signed, so that it holds for some days without a connection. */
import { mayUse, type Feature, type Rights } from "../data/tiers";
import { account, api, online } from "./api";

const KEY = "zerobook.rights";
interface Kept { note: string; mark: string; key: JsonWebKey }
const NONE: Rights = { pro: false, looks: false };
let now: Rights = NONE;

const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** Null when the mark is wrong, the time is over or it is somebody else's. */
export async function readNote(k: Kept, player: string, at: number): Promise<Rights | null> {
  try {
    const key = await crypto.subtle.importKey("jwk", k.key, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    if (!(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, bytes(k.mark), new TextEncoder().encode(k.note)))) return null;
    const n = JSON.parse(new TextDecoder().decode(bytes(k.note))) as Rights & { player: string; until: number };
    return n.player === player && n.until > at ? { pro: n.pro, looks: n.looks } : null;
  } catch {
    return null;
  }
}

export const rights = (): Rights => now;
export const may = (f: Feature): boolean => mayUse(f, now);

export async function loadRights(): Promise<void> {
  const a = account();
  if (!online() || !a) return void (now = NONE);
  let kept: Kept | null = null;
  try {
    kept = JSON.parse(localStorage.getItem(KEY) ?? "null") as Kept | null;
  } catch {
    // Something else wrote there. The server will say.
  }
  if (kept) now = (await readNote(kept, a.id, Date.now())) ?? NONE;
  const fresh = await api<Kept>("GET", "rights").catch(() => null);
  if (!fresh) return;
  now = (await readNote(fresh, a.id, Date.now())) ?? NONE;
  localStorage.setItem(KEY, JSON.stringify({ note: fresh.note, mark: fresh.mark, key: fresh.key }));
}
