import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

/** Headers that dist/_headers gives every path ("/*"), as Cloudflare would send them. */
function siteHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  let inAll = false;
  for (const line of readFileSync("dist/_headers", "utf8").split("\n")) {
    if (line.startsWith("#") || !line.trim()) continue;
    if (!line.startsWith(" ")) {
      inAll = line.trim() === "/*";
      continue;
    }
    if (!inAll) continue;
    const at = line.indexOf(":");
    headers[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  return headers;
}

test("the game runs under the production security headers without CSP violations", async ({ page }) => {
  const headers = siteHeaders();
  expect(headers["Content-Security-Policy"]).toContain("default-src 'self'");
  // The preview server does not read _headers, so add them to every response here.
  await page.route("**/*", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), ...headers } });
  });
  const violations: string[] = [];
  await page.exposeFunction("reportViolation", (v: string) => violations.push(v));
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) =>
      (window as unknown as { reportViolation: (v: string) => void }).reportViolation(`${e.violatedDirective} ${e.blockedURI}`),
    );
  });

  await page.goto("/");
  for (const name of ["2", "Europe", "All flags", "Start game"]) await page.getByRole("button", { name }).click();
  await expect(page.getByAltText("Flag")).toHaveJSProperty("complete", true);
  await page.getByRole("button", { name: "Show me" }).click();
  await page.getByRole("button", { name: "Correct" }).click();
  await expect(page.getByText("Joey 1")).toBeVisible();
  expect(violations).toEqual([]);
});

test("icons, manifest and link-preview image are served", async ({ page, request }) => {
  await page.goto("/");
  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(og).toMatch(/^https:\/\/.+\/og-image\.png$/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /flag/i);

  const paths = [new URL(og!).pathname, "/apple-touch-icon.png", "/icon-192.png", "/icon-512.png"];
  for (const path of paths) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    expect(res.headers()["content-type"], path).toBe("image/png");
  }
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.name).toBe("Guess the Flag");
  for (const icon of manifest.icons) expect((await request.get(icon.src)).status(), icon.src).toBe(200);
});
