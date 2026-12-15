import { expect, test, type Page } from "@playwright/test";
import { flagsFor } from "../../src/game/flags.ts";

const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();

async function answer(page: Page, correct: boolean): Promise<void> {
  await press(page, "Show me");
  await press(page, correct ? "Correct" : "Wrong");
}

test("a whole South America game ends with the winner on top", async ({ page }) => {
  await page.goto("/");
  await press(page, "South America");
  await press(page, "All flags");
  await expect(page.getByText("12 flags, 6 for each player")).toBeVisible();
  await press(page, "Start game");

  const flags = flagsFor("south-america", false);
  for (let i = 0; i < 12; i++) {
    const image = page.getByAltText("Flag");
    const code = (await image.getAttribute("src"))!.match(/(\w+)\.png$/)![1];
    await press(page, "Show me");
    await expect(page.getByText(flags.find((f) => f.code === code)!.name, { exact: true })).toBeVisible();
    await expect(image).toHaveAttribute("src", `/img-flags/${code}.png`);
    // Joey misses everything, Phoebe gets everything.
    await press(page, i % 2 ? "Correct" : "Wrong");
  }

  await expect(page.getByRole("heading", { name: "Phoebe wins!" })).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveText(["1. Phoebe 6", "2. Joey 0"]);
});

test("a tie names every winner, and Play again keeps names and settings", async ({ page }) => {
  await page.goto("/");
  await press(page, "3");
  await page.getByLabel("Name of player 1").fill("Ondřej");
  await page.getByLabel("Name of player 3").fill("Zoë");
  await press(page, "10");
  await press(page, "Start game");
  for (let i = 0; i < 9; i++) await answer(page, i % 3 !== 1);

  await expect(page.getByRole("heading", { name: "It's a tie!" })).toBeVisible();
  await expect(page.getByText("Ondřej and Zoë share first place")).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveText(["1. Ondřej 3", "1. Zoë 3", "3. Phoebe 0"]);

  await press(page, "Play again");
  await expect(page.locator(".player")).toHaveText(["Ondřej 0", "Phoebe 0", "Zoë 0"]);
  for (let i = 0; i < 9; i++) await answer(page, i === 0);
  await expect(page.getByRole("heading", { name: "Ondřej wins!" })).toBeVisible();

  await press(page, "Change settings");
  await expect(page.getByLabel("Name of player 1")).toHaveValue("Ondřej");
  await expect(page.getByRole("button", { name: "10", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Continue game" })).toBeHidden();
});

test("a game survives a reload and a visit to the menu", async ({ page }) => {
  await page.goto("/");
  await press(page, "Start game");
  await answer(page, true);
  await press(page, "Show me");
  const flag = await page.getByAltText("Flag").getAttribute("src");
  const name = await page.locator(".answer").textContent();

  const expectSameTurn = async () => {
    await expect(page.locator(".player")).toHaveText(["Joey 1", "Phoebe 0"]);
    await expect(page.getByAltText("Flag")).toHaveAttribute("src", flag!);
    await expect(page.locator(".answer")).toHaveText(name!);
  };
  await page.reload();
  await expectSameTurn();

  await press(page, "Menu");
  await page.reload();
  await press(page, "Continue game");
  await expectSameTurn();
});

test("the game works when storage is blocked", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    });
  });
  await page.goto("/");
  await press(page, "Start game");
  await answer(page, true);
  await expect(page.getByText("Joey 1")).toBeVisible();
});

test("the widest flag, the longest answer and long names fit without scrolling", async ({ page }) => {
  const longest = flagsFor("all", true).map((f) => f.name).sort((a, b) => b.length - a.length)[0]!;
  // Show Qatar (the widest image) whatever flag is drawn.
  await page.route("**/img-flags/*.png", (route) => route.fulfill({ path: "public/img-flags/qa.png" }));
  await page.goto("/");
  await press(page, "5");
  for (let i = 1; i <= 5; i++) await page.getByLabel(`Name of player ${i}`).fill("WWWWWWWWWWWW");
  await press(page, "Start game");
  await press(page, "Show me");
  await page.locator(".answer").evaluate((e, name) => (e.textContent = name), longest);
  await expect(page.getByRole("button", { name: "Wrong" })).toBeInViewport({ ratio: 1 });
  const overflow = await page.evaluate(() => {
    const d = document.documentElement;
    return [d.scrollWidth - d.clientWidth, d.scrollHeight - d.clientHeight];
  });
  expect(overflow).toEqual([0, 0]);
  // "Fits" must not mean the flag was squeezed away.
  expect((await page.getByAltText("Flag").boundingBox())!.height).toBeGreaterThan(120);
});

test("button text has enough contrast", async ({ page }) => {
  /** The lowest WCAG contrast ratio between text and background among the buttons on screen. */
  const lowest = () =>
    page.getByRole("button").evaluateAll((buttons) => {
      const luminance = (color: string) => {
        const [r, g, b] = color.match(/[\d.]+/g)!.map((c) => {
          const v = Number(c) / 255;
          return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
      };
      return Math.min(
        ...buttons.map((b) => {
          const style = getComputedStyle(b);
          if (style.opacity !== "1") return 0;
          const [dark, light] = [luminance(style.color), luminance(style.backgroundColor)].sort((x, y) => x - y);
          return (light! + 0.05) / (dark! + 0.05);
        }),
      );
    });
  await page.goto("/");
  expect(await lowest()).toBeGreaterThanOrEqual(4.5);
  await press(page, "Start game");
  expect(await lowest()).toBeGreaterThanOrEqual(4.5);
});

test("the game can be played with the keyboard", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start game" }).focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("Enter"); // start, show me, correct
  await expect(page.getByText("Joey 1")).toBeVisible();
});
