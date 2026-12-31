import { expect, it } from "vitest";
import { NoticeQueue, SHOWN_MS } from "./notice";

it("shows one message at a time, for four seconds, and keeps the important ones", () => {
  const seen: (string | null)[] = [];
  const jobs: [() => void, number][] = [];
  const q = new NoticeQueue((n) => seen.push(n?.words ?? null), (w, ms) => jobs.push([w, ms]));
  q.add({ words: "a", keep: true });
  q.add({ words: "a" });
  q.add({ words: "b" });
  expect(seen).toEqual(["a"]);
  expect(jobs.map(([, ms]) => ms)).toEqual([SHOWN_MS]);
  jobs.shift()![0]();
  expect(seen).toEqual(["a", "b"]);
  jobs.shift()![0]();
  expect(seen).toEqual(["a", "b", null]);
  q.add({ words: "c" });
  expect(seen[3]).toBe("c");
  expect(q.past.map((p) => p.words)).toEqual(["a"]);
  for (let i = 0; i < 40; i++) q.add({ words: `n${i}`, keep: true });
  expect(q.past.length).toBe(20);
});
