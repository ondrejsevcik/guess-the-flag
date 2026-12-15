import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { FLAGS, flagImage, flagsFor, REGIONS } from "../../src/game/flags.ts";

const all = flagsFor("all", true);
const codes = (region: Parameters<typeof flagsFor>[0]) => flagsFor(region, true).map((f) => f.code);

test("each region gives its own flags", () => {
  expect(codes("south-america")).toContain("br");
  expect(codes("south-america")).not.toContain("au");
  expect(codes("oceania")).toContain("au");
  expect(codes("asia")).toContain("af");
  for (const { value } of REGIONS) {
    if (value !== "all") expect(flagsFor(value, true)).toEqual(FLAGS[value]);
  }
});

test("territories are left out unless asked for", () => {
  const countries = flagsFor("all", false).map((f) => f.code);
  // 193 UN members, 2 observers (Palestine, Vatican City), Kosovo and Taiwan.
  expect(countries.length).toBe(197);
  expect(countries).toEqual(expect.arrayContaining(["ps", "va", "xk", "tw"]));
  expect(countries).not.toContain("gl");
  expect(all.map((f) => f.code)).toContain("gl");
});

test("no country appears twice in a region or in All", () => {
  for (const { value } of REGIONS) {
    expect(new Set(codes(value)).size, value).toBe(codes(value).length);
    expect(new Set(flagsFor(value, true).map((f) => f.name)).size, value).toBe(codes(value).length);
  }
  expect(new Set(Object.values(FLAGS).flat().map((f) => f.code)).size).toBe(all.length);
});

test("every flag has an image, and no two flags share one", () => {
  const seen = new Map<string, string>();
  for (const flag of all) {
    const path = "public" + flagImage(flag);
    expect(existsSync(path), path).toBe(true);
    const hash = createHash("sha256").update(readFileSync(path)).digest("hex");
    expect(seen.get(hash), `${flag.name} has the same image as`).toBeUndefined();
    seen.set(hash, flag.name);
  }
});
