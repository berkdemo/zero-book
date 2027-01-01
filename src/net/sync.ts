/** Sends the save by itself: some seconds after the last change, when the page goes away, and when the line is back. The game never waits for it. */
import type { SavedState } from "../data/schema";
import { account, ApiError, online, sendSave } from "./api";

export type SyncState = "off" | "saved" | "waiting" | "sending" | "offline" | "conflict";
const WAIT_MS = 20000;

let state: SyncState = "off";
let latest: SavedState | null = null;
let timer = 0;
let show: (s: SyncState) => void = () => {};
const turn = (s: SyncState) => {
  state = s;
  show(s);
};

export const syncState = (): SyncState => (online() && account()?.auto ? (state === "off" ? "saved" : state) : "off");
export const onSync = (f: (s: SyncState) => void): void => void (show = f);
/** After the player chose between two saves. */
export const settled = (): void => {
  latest = null;
  turn("saved");
};

/** The game kept something new. Two devices that disagree wait for the player; nothing is written over. */
export function changed(save: SavedState): void {
  if (!online() || !account()?.auto || state === "conflict") return;
  latest = save;
  if (state !== "sending") turn("waiting");
  clearTimeout(timer);
  timer = window.setTimeout(() => void flush(), WAIT_MS);
}

export async function flush(leaving = false): Promise<void> {
  clearTimeout(timer);
  if (!latest || state === "sending" || state === "conflict" || !account()?.auto) return;
  const sent = latest;
  latest = null;
  turn("sending");
  try {
    await sendSave(sent, { keepalive: leaving });
    turn(latest ? "waiting" : "saved");
    if (latest) changed(latest);
  } catch (e) {
    latest ??= sent;
    if (e instanceof ApiError && e.message === "newer save") return turn("conflict");
    turn("offline");
    // A save the server refuses for good is not sent every minute.
    if (!(e instanceof ApiError) || e.status >= 500 || e.status === 429) timer = window.setTimeout(() => void flush(), 60000);
  }
}

if (typeof window !== "undefined") {
  addEventListener("online", () => void flush());
  document.addEventListener("visibilitychange", () => document.hidden && void flush(true));
}
