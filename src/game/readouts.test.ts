import { afterEach, expect, it } from "vitest";
import { bulletText, PRESETS, pressureText, readoutsFrom, setReadouts, tempText, windText } from "./readouts";

afterEach(() => setReadouts(PRESETS.metric));

it("writes the same air in each unit", () => {
  expect([tempText(-3), windText(1.5, "tr"), pressureText(994.2, "tr"), bulletText(940)]).toEqual(["-3 °C", "1,5 m/s", "994 hPa", "940 m/s"]);
  setReadouts(PRESETS.us);
  expect([tempText(-3), windText(4.4704, "en"), pressureText(1013.25, "en"), bulletText(940)]).toEqual(["27 °F", "10 mph", "29.92 inHg", "3084 fps"]);
  setReadouts({ temp: "C", wind: "kmh", pressure: "mmHg", bullet: "mps" });
  expect([windText(5, "tr"), pressureText(1013.25, "tr")]).toEqual(["18 km/h", "760 mmHg"]);
});

it("fills what a save does not say from the preset", () => {
  expect(readoutsFrom(undefined, "us")).toEqual(PRESETS.us);
  expect(readoutsFrom({ temp: "K", wind: "toString", pressure: 5 }, "metric")).toEqual(PRESETS.metric);
  expect(readoutsFrom({ temp: "C" }, "us")).toEqual({ ...PRESETS.us, temp: "C" });
});
