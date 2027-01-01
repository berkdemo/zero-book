import { describe, expect, it } from "vitest";
import { mapById, openMaps, RANGE_MAPS } from "./maps";

describe("range maps", () => {
  it("opens every range but the owner's own, which waits for his photographs", () => {
    expect(openMaps().map((m) => m.id)).toEqual(["club", "texas", "valley", "wyoming", "appalachia", "arizona", "carpathia", "anatolia", "coast", "snow", "tunnel", "field"]);
    expect(RANGE_MAPS.filter((m) => m.status === "planned").map((m) => m.id)).toEqual(["owner"]);
  });

  it("falls back to the club when a planned map is requested", () => {
    expect(mapById("owner").id).toBe("club");
    expect(mapById("texas").distancesM).toContain(300);
    expect(mapById("texas").distancesM).toContain(2000);
  });
});
