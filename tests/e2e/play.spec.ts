import { expect, test, type Page } from "@playwright/test";
import { FLAGS, flagsFor } from "../../src/game/flags.ts";

const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();

test("a whole South America game ends with the winner on top", async ({ page }) => {
  await page.goto("/");
  await press(page, "South America");
  await press(page, "Start game");

  const flags = FLAGS["south-america"];
  for (let i = 0; i < flags.length; i++) {
    const image = page.getByAltText("Flag");
    const code = (await image.getAttribute("src"))!.match(/(\w+)\.png$/)![1];
    await press(page, "Show me");
    await expect(page.getByText(flags.find((f) => f.code === code)!.name, { exact: true })).toBeVisible();
    await expect(image).toHaveAttribute("src", `/img-flags/${code}.png`);
    // Joey misses everything, Phoebe gets everything.
    await press(page, i % 2 ? "Correct" : "Wrong");
  }

  await expect(page.getByRole("listitem")).toHaveText([`Phoebe - ${Math.floor(flags.length / 2)}`, "Joey - 0"]);
  await press(page, "New game");
  await expect(page.getByRole("button", { name: "Start game" })).toBeVisible();
});

test("the widest flag and the longest name fit without scrolling", async ({ page }) => {
  const longest = flagsFor("all").map((f) => f.name).sort((a, b) => b.length - a.length)[0]!;
  // Show Qatar (the widest image) whatever flag is drawn.
  await page.route("**/img-flags/*.png", (route) => route.fulfill({ path: "public/img-flags/qa.png" }));
  await page.goto("/");
  await press(page, "5");
  await press(page, "Start game");
  await press(page, "Show me");
  await page.locator(".answer").evaluate((e, name) => (e.textContent = name), longest);
  await expect(page.getByRole("button", { name: "Wrong" })).toBeInViewport({ ratio: 1 });
  const overflow = await page.evaluate(() => {
    const d = document.documentElement;
    return [d.scrollWidth - d.clientWidth, d.scrollHeight - d.clientHeight];
  });
  expect(overflow).toEqual([0, 0]);
});

test("the game can be played with the keyboard", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start game" }).focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("Enter"); // start, show me, correct
  await expect(page.getByText("Joey 1")).toBeVisible();
});
