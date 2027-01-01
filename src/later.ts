/** Pages that few people open first. Their code arrives when they are opened, or while the game has nothing to do. */

const parts: (() => Promise<unknown>)[] = [];

/** The module once it is here, or undefined while it is on its way; `then` runs when it has come. */
export function later<T>(load: () => Promise<T>): { now: () => T | undefined; ask: (then: () => void, failed: (e: unknown) => void) => void } {
  let here: T | undefined;
  const get = () => load().then((m) => (here = m));
  parts.push(get);
  return { now: () => here, ask: (then, failed) => void get().then(then, failed) };
}

/** One after another, so a slow line is not filled. What fails is tried again when its page is opened. */
export async function fetchRest(): Promise<void> {
  for (const get of parts) await get().catch(() => {});
}
