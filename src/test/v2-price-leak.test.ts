import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

describe("Priority 1 — zero reference prices in any static JS asset", () => {
  it("no built JS chunk in dist/assets/ may contain hardcoded MJ-CAT reference prices", () => {
    const assetsDir = join(process.cwd(), "dist", "assets");
    if (!existsSync(assetsDir)) {
      throw new Error("dist/assets does not exist — run `npm run build` before this security check");
    }
    const jsFiles = readdirSync(assetsDir).filter((name) => name.endsWith(".js"));
    expect(jsFiles.length).toBeGreaterThan(0);

    const priceMapPattern = /"MJ-CAT-0(?:0[1-9]|[1-3][0-9]|4[0-7])"\s*:\s*\d+(?:e\d+)?/i;
    const leaks: string[] = [];
    for (const file of jsFiles) {
      const content = readFileSync(join(assetsDir, file), "utf8");
      if (priceMapPattern.test(content)) {
        leaks.push(file);
      }
    }
    expect(leaks).toEqual([]);
  });
});
