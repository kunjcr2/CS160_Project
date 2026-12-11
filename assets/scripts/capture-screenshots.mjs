// Captures demo-mode screenshots of the Care Companion frontend.
// Usage (from the repo root, after `npm ci` in Dev/Frontend and `npm --prefix Dev/Frontend run dev`):
//   node assets/scripts/capture-screenshots.mjs assets/images/screenshots
import { createRequire } from "node:module";
const require = createRequire(new URL("../../Dev/Frontend/package.json", import.meta.url));
const { chromium } = require("@playwright/test");

const out = process.argv[2];
const url = "http://127.0.0.1:5173/";
const browser = await chromium.launch({ channel: "chrome", headless: true });

async function fresh(viewport = { width: 1440, height: 900 }, extra = {}) {
  const ctx = await browser.newContext({ viewport, timezoneId: "America/Los_Angeles", deviceScaleFactor: 2, ...extra });
  const page = await ctx.newPage();
  await page.goto(url);
  await page.getByText("Demo mode", { exact: true }).waitFor();
  await page.waitForTimeout(1200);
  return { ctx, page };
}
const shot = (page, name, opts = {}) => page.screenshot({ path: `${out}/${name}.png`, ...opts });

// 1. Home, desktop
let { ctx, page } = await fresh();
await shot(page, "01-home-desktop");
await shot(page, "02-home-desktop-full", { fullPage: true });

// 2. Conversation proposal + confirmation card
await page.getByLabel("Your message", { exact: true }).fill("I'd like to book a doctor appointment next week.");
await page.getByRole("button", { name: "Send", exact: true }).click();
await page.getByRole("button", { name: "Confirm", exact: true }).first().waitFor({ timeout: 10000 });
await page.waitForTimeout(600);
await page.getByRole("button", { name: "Confirm", exact: true }).first().scrollIntoViewIfNeeded();
await shot(page, "03-conversation-confirmation");
await page.getByRole("button", { name: "Confirm", exact: true }).first().click();
await page.waitForTimeout(1500);
await shot(page, "04-conversation-confirmed");
await ctx.close();

// 3. Reminders: medication taken
({ ctx, page } = await fresh());
const med = page.getByRole("article", { name: "Medication reminder", exact: true });
await med.scrollIntoViewIfNeeded();
await shot(page, "05-reminders-due");
await med.getByRole("button", { name: "Taken", exact: true }).click();
await page.waitForTimeout(800);
await shot(page, "06-reminder-taken");
await ctx.close();

// 4. Care tasks: find appointments
({ ctx, page } = await fresh());
await page.getByRole("button", { name: "Find appointments", exact: true }).click();
await page.waitForTimeout(600);
const find = page.getByRole("button", { name: "Find times", exact: true });
if (await find.count()) { await find.click(); await page.waitForTimeout(1200); }
await find.scrollIntoViewIfNeeded().catch(() => {});
await shot(page, "07-care-find-appointments");
const review = page.getByRole("button", { name: "Review this time" }).first();
if (await review.count()) {
  await review.click();
  await page.waitForTimeout(1000);
  await page.getByRole("button", { name: "Confirm", exact: true }).first().scrollIntoViewIfNeeded();
  await shot(page, "08-care-booking-review");
}
await ctx.close();

// 5. Other care tasks
for (const [label, name] of [
  ["My medications", "09-care-medications"],
  ["Message my doctor", "10-care-message-doctor"],
  ["Prescription refills", "11-care-refills"],
  ["Help", "12-care-help"],
  ["Preview support queue", "13-support-queue-preview"],
  ["Medicare information", "17-care-medicare-info"],
]) {
  ({ ctx, page } = await fresh());
  const btn = page.getByRole("button", { name: label, exact: true });
  await btn.click();
  await page.waitForTimeout(1200);
  await page.locator("#care-tasks").scrollIntoViewIfNeeded().catch(() => {});
  await page.evaluate(() => document.querySelector("#care-tasks")?.scrollIntoView({ block: "start" }));
  await page.waitForTimeout(300);
  await shot(page, name);
  await ctx.close();
}

// 6. Larger text
({ ctx, page } = await fresh());
await page.getByRole("button", { name: "Larger text", exact: true }).click();
await page.waitForTimeout(600);
await shot(page, "14-larger-text");
await ctx.close();

// 7. Mobile
({ ctx, page } = await fresh({ width: 390, height: 844 }, { isMobile: true, hasTouch: true }));
await shot(page, "15-home-mobile");
await shot(page, "16-home-mobile-full", { fullPage: true });
await ctx.close();

await browser.close();
console.log("done");
