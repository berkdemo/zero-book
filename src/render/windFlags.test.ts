import { describe, expect, it } from "vitest";
import { windYaw } from "./windFlags";

describe("flags", () => {
  // +x turned by yaw about y points to (cos, -sin) in x and z.
  const to = (clock: number) => {
    const yaw = windYaw({ speedMps: 3, clock });
    return [Math.cos(yaw), -Math.sin(yaw)].map((v) => Math.round(v) || 0);
  };
  it("stream away from where the wind comes from", () => {
    expect(to(3)).toEqual([-1, 0]);
    expect(to(9)).toEqual([1, 0]);
    expect(to(12)[1]).toBe(1);
    expect(to(6)[1]).toBe(-1);
  });
});
