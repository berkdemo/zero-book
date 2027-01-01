/** What Escape does on the range. The browser takes the first press while the mouse is caught; the game sees only that it was let go. */

export interface EscapeState {
  sheet: string | null;
  /** The replay of a shot is open. */
  watching: boolean;
  /** Milliseconds since the browser let the mouse go. */
  sinceUnlockMs: number;
}

/** The order: nothing twice for one press, then the settings back to the pause, then any panel shut, then a replay shut, then the pause. */
export function escapeDoes(s: EscapeState): "nothing" | "close" | "back" | "replay" | "pause" {
  if (s.sinceUnlockMs < 250) return "nothing";
  if (s.sheet === "settings") return "back";
  if (s.sheet) return "close";
  return s.watching ? "replay" : "pause";
}

/** The mouse came free. Only when the player did not ask for it by opening something, and the window is still in front. */
export const unlockPauses = (s: { asked: boolean; sheet: string | null; focused: boolean }): boolean => !s.asked && !s.sheet && s.focused;
