// Renders the PNG icons and the link-preview image into public/ with the
// Playwright Chromium the e2e tests use: node scripts/make-images.ts
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const dataUri = (path: string, type: string) => `data:${type};base64,${readFileSync(path).toString("base64")}`;
const iconUri = dataUri("public/icon.svg", "image/svg+xml");
const icon = (size: number) => `<body style="margin:0"><img src="${iconUri}" width="${size}" height="${size}" style="display:block">`;

const flags = ["br", "jp", "za", "ca", "np", "kr", "se", "ke", "gr"]
  .map((code) => `<div><img src="${dataUri(`public/img-flags/${code}.png`, "image/png")}"></div>`)
  .join("");
const preview = `<style>
  body { margin: 0; width: 1200px; height: 630px; box-sizing: border-box; padding: 0 64px; display: flex; align-items: center; gap: 56px;
    background: #20537b; color: #fff; font-family: "Helvetica Neue", Arial, sans-serif; }
  section { flex: 1; }
  h1 { font-size: 92px; line-height: 1; margin: 0; }
  p { font-size: 34px; line-height: 1.3; margin: 28px 0 0; }
  main { display: grid; grid-template-columns: repeat(3, 180px); gap: 24px; }
  main div { height: 120px; display: flex; align-items: center; justify-content: center; }
  main img { max-width: 100%; max-height: 100%; border-radius: 6px; }
</style>
<section><h1>Guess the Flag</h1><p>Party game for 2–5 players on one shared screen.</p></section><main>${flags}</main>`;

const browser = await chromium.launch();
async function render(html: string, width: number, height: number, file: string): Promise<void> {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(html);
  await page.screenshot({ path: `public/${file}` });
  await page.close();
}
await render(icon(180), 180, 180, "apple-touch-icon.png");
await render(icon(192), 192, 192, "icon-192.png");
await render(icon(512), 512, 512, "icon-512.png");
await render(preview, 1200, 630, "og-image.png");
await browser.close();
