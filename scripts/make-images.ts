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
const fontUri = (path: string) => dataUri(`node_modules/@fontsource-variable/${path}-normal.woff2`, "font/woff2");
const preview = `<style>
  @font-face { font-family: Rubik; font-weight: 300 900; src: url(${fontUri("rubik/files/rubik-latin-wght")}); }
  @font-face { font-family: Fraunces; font-weight: 100 900; src: url(${fontUri("fraunces/files/fraunces-latin-soft")}); }
  body { margin: 0; width: 1200px; height: 630px; box-sizing: border-box; padding: 0 64px; display: flex; align-items: center; gap: 56px;
    background: #74204f; color: #fff6e3; font-family: Rubik, sans-serif; }
  section { flex: 1; }
  h1 { font: 800 128px/0.92 Fraunces; font-variation-settings: "SOFT" 100; letter-spacing: -0.035em; margin: 0; }
  p { font-size: 32px; font-weight: 500; line-height: 1.3; margin: 28px 0 0; }
  main { display: grid; grid-template-columns: repeat(3, 180px); gap: 24px; }
  main div { height: 120px; display: flex; align-items: center; justify-content: center; }
  main img { max-width: 100%; max-height: 100%; filter: drop-shadow(0 0 1px #fff6e3) drop-shadow(0 5px 0 rgb(29 20 36 / 0.3)); }
</style>
<section><h1>Guess the Flag</h1><p>Play solo or with 2–5 players on one screen.</p></section><main>${flags}</main>`;

const browser = await chromium.launch();
async function render(html: string, width: number, height: number, file: string): Promise<void> {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `public/${file}` });
  await page.close();
}
await render(icon(180), 180, 180, "apple-touch-icon.png");
await render(icon(192), 192, 192, "icon-192.png");
await render(icon(512), 512, 512, "icon-512.png");
await render(preview, 1200, 630, "og-image.png");
await browser.close();
