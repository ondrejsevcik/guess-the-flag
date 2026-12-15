import { defineConfig, devices } from "@playwright/test";

const PORT = 4173;

// Every spec runs at the five sizes the layout is designed for. Phones and
// the tablet use WebKit, since that is what iPhones and iPads run.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "phone-portrait", use: { browserName: "webkit", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } },
    { name: "phone-small", use: { browserName: "webkit", viewport: { width: 375, height: 553 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } },
    { name: "phone-landscape", use: { browserName: "webkit", viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } },
    { name: "tablet", use: { browserName: "webkit", viewport: { width: 1024, height: 768 }, hasTouch: true } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
  ],
  // Tests run against the production build, the same files Cloudflare serves.
  // `npm run test:e2e` builds first, so a preview server left running still
  // serves the current code.
  webServer: {
    command: `npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
