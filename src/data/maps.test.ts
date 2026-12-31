import { describe, expect, it } from "vitest";
import { mapById, openMaps, RANGE_MAPS } from "./maps";

describe("range maps", () => {
  it("opens the club, the Texas ranch and the valley, and keeps the rest planned", () => {
    expect(openMaps().map((m) => m.id)).toEqual(["club", "texas", "valley"]);
    expect(RANGE_MAPS.filter((m) => m.status === "planned").map((m) => m.id)).toEqual([
      "wyoming",
      "appalachia",
      "arizona",
      "snow",
      "tunnel",
      "owner",
    ]);
  });

  it("falls back to the club when a planned map is requested", () => {
    expect(mapById("wyoming").id).toBe("club");
    expect(mapById("texas").distancesM).toContain(300);
    expect(mapById("texas").distancesM).toContain(2000);
  });
});
