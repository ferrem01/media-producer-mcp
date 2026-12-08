import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The Quotient app moved to the 2026 brand (warm brown/ink neutrals, brand blue,
// green, red); the captured app mockups follow it. scripts/rebrand-colors.mjs is
// the one mapping. A capture that skips it still carries the old cool palette.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOCKS = path.resolve(__dirname, "../src/components/mockups");
const FILES = [
  ...fs.readdirSync(MOCKS).filter((f) => /^(quotient|audience|lead-score)-.*\.component\.html$/.test(f)).map((f) => path.join(MOCKS, f)),
  path.resolve(__dirname, "../src/components/shared/lead-score.js"),
  path.resolve(__dirname, "../src/components/shared/activity-feed.js"),
  path.resolve(__dirname, "../src/components/shared/capture-performance.js"),
];

describe("the Quotient app mockups are on the 2026 brand", () => {
  it("none of the old app's tell-tale colors survive", () => {
    for (const f of FILES) {
      const src = fs.readFileSync(f, "utf-8").toLowerCase();
      for (const old of ["#393bf5", "#17171c", "#54545f", "#eff0f6", "rgb(23, 23, 28)", "rgb(84, 84, 95)", "rgb(239, 240, 246)", "#4b3fd6", "#3b82f6"]) {
        expect(src, `${path.basename(f)} has ${old}`).not.toContain(old);
      }
    }
  });
});
