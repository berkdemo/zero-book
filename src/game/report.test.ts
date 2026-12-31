import { describe, expect, it } from "vitest";
import { freshState } from "./storage";
import { academyDone, NEEDED, readReport, reportOf, reportsCsv } from "./report";
import { picturePdf } from "../dope/picturePdf";

const now = new Date("2027-01-04T10:00:00Z");

describe("student reports", () => {
  it("needs every lesson but the optional one", () => {
    expect(academyDone(NEEDED)).toBe(true);
    expect(academyDone(NEEDED.slice(1))).toBe(false);
    expect(NEEDED).not.toContain("safety");
  });

  it("survives the trip through a file", () => {
    const state = { ...freshState(), lessonsDone: ["scope", "wind"], roundsFired: 120, bestGroup: { spreadM: 0.0291, distanceM: 100 } as never };
    const report = reportOf(state, "Ayşe Yılmaz", now);
    expect(report.bestGroupMoa).toBeCloseTo(1, 2);
    expect(readReport(JSON.stringify(report))).toEqual(report);
  });

  it("drops what it does not know and never lets a name become a formula", () => {
    expect(readReport("nope")).toBeNull();
    expect(readReport('{"kind":"other"}')).toBeNull();
    const odd = readReport(JSON.stringify({ kind: "zero-book-student", name: '=HYPERLINK("x")', lessonsDone: ["hack", "wind"], rounds: "9", stages: [{ id: "nope" }, null] }))!;
    expect(odd).toMatchObject({ lessonsDone: ["wind"], rounds: 0, stages: [] });
    expect(reportsCsv([odd], ["a"])).toContain(`"'=HYPERLINK(""x"")"`);
  });

  it("writes a PDF whose table points at its objects", async () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0, 1, 2, 0xff, 0xd9]);
    const bytes = new Uint8Array(await picturePdf(jpeg, 1600, 1130).arrayBuffer());
    const text = new TextDecoder("latin1").decode(bytes);
    const table = text.slice(text.lastIndexOf("xref\n0 6")).split("\n").slice(3, 8);
    table.forEach((line, i) => expect(text.slice(Number(line.slice(0, 10))).startsWith(`${i + 1} 0 obj`)).toBe(true));
    expect(text).toContain("[0 0 842 595]");
  });
});
