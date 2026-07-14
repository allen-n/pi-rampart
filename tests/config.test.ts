import { describe, expect, it } from "vitest";
import { readConfig } from "../src/config.js";

describe("readConfig", () => {
  it("defaults to enabled with cpu Rampart options", () => {
    const config = readConfig({});

    expect(config.enabled).toBe(true);
    expect(config.guardOptions).toEqual({ device: "cpu" });
  });

  it("parses false-like enabled values", () => {
    expect(readConfig({ PI_RAMPART_ENABLED: "false" }).enabled).toBe(false);
    expect(readConfig({ PI_RAMPART_ENABLED: "0" }).enabled).toBe(false);
    expect(readConfig({ PI_RAMPART_ENABLED: "no" }).enabled).toBe(false);
  });

  it("parses true-like heuristics-only values", () => {
    const config = readConfig({ PI_RAMPART_HEURISTICS_ONLY: "true" });

    expect(config.guardOptions).toMatchObject({ heuristicsOnly: true, device: "cpu" });
  });

  it("parses model and min score", () => {
    const config = readConfig({
      PI_RAMPART_MODEL: "./model",
      PI_RAMPART_MIN_SCORE: "0.72",
    });

    expect(config.guardOptions).toMatchObject({ model: "./model", minScore: 0.72, device: "cpu" });
  });

  it("ignores invalid min score", () => {
    const config = readConfig({ PI_RAMPART_MIN_SCORE: "not-a-number" });

    expect(config.guardOptions).toEqual({ device: "cpu" });
  });

  it("parses comma-separated keep labels", () => {
    const config = readConfig({ PI_RAMPART_KEEP_LABELS: "CITY, STATE,ZIP_CODE" });

    expect(config.guardOptions.keepLabels).toEqual(["CITY", "STATE", "ZIP_CODE"]);
  });
});
