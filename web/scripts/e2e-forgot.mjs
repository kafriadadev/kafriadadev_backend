// Password reset, JavaScript off: AUT-05 ask for a code -> enter it with a new
// password -> sign in with the new password.
//
//   IDENTIFIER=<phone or email> NEW_PASSWORD=<phrase> CODE_CMD=<cmd> node scripts/e2e-forgot.mjs
//
// CODE_CMD prints the code; it receives IDENTIFIER as its last argument.
// CHANGES the account's password, so use a throwaway account.
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const CODE_CMD = (process.env.CODE_CMD ?? "").split(" ").filter(Boolean);
const id = process.env.IDENTIFIER;
const password = process.env.NEW_PASSWORD;
if (!CODE_CMD.length || !id || !password) throw new Error("Set IDENTIFIER, NEW_PASSWORD and CODE_CMD");

const browser = await chromium.launch({ channel: "msedge" });
const page = await (await browser.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, javaScriptEnabled: false })).newPage();
let failed = 0;
const check = (label, ok) => {
  console.log(`${ok ? "  ok  " : "  FAIL"}  ${label}`);
  if (!ok) failed++;
};

await page.goto(`${BASE}/forgot`, { waitUntil: "load" });
await page.fill("#phone", id);
await Promise.all([page.waitForURL(/\/forgot\?/, { timeout: 90_000 }), page.click("form button[type=submit]")]);
check(`AUT-05 sends a code (${new URL(page.url()).search})`, new URL(page.url()).searchParams.get("sent") === "1");

const code = execFileSync(CODE_CMD[0], [...CODE_CMD.slice(1), id], { encoding: "utf8" }).trim();
check(`the code arrived (${code ? "found" : "missing"})`, /^\d{6}$/.test(code));
await page.fill("#code", code);
await page.fill("#new_password", password);
await Promise.all([page.waitForURL(/\/(sign-in|forgot)\?/, { timeout: 90_000 }), page.locator("#new_password").locator("xpath=ancestor::form").locator("button[type=submit]").click()]);
check(`the new password is accepted (${new URL(page.url()).pathname})`, page.url().includes("/sign-in?reset=1"));

await page.fill("#phone", id);
await page.fill("#password", password);
await Promise.all([page.waitForLoadState("load"), page.click("form button[type=submit]")]);
await page.waitForLoadState("networkidle");
check(`signs in with the new password (${new URL(page.url()).pathname})`, !page.url().includes("/sign-in"));

await browser.close();
console.log(failed ? `\n${failed} FAILED` : "\nall passed");
process.exit(failed ? 1 : 0);
