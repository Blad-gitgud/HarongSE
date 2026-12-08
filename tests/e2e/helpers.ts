import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page } from "@playwright/test";

export async function resetDemoData(page: Page) {
  await page.goto("/listings");
  await page.getByRole("button", { name: "Reset demo data" }).click();
  const dialog = page.getByRole("dialog", { name: "Reset demo data?" });
  await dialog.getByRole("button", { name: "Reset demo data" }).click();
  await expect(page.getByRole("status")).toContainText("Demo data reset");
}

export async function switchDemoRole(
  page: Page,
  role: "student" | "owner" | "admin",
  accountId?: string,
) {
  await page.getByLabel("View as").selectOption(role);
  if (accountId) {
    const accountLabel = role === "student"
      ? "Student demo account"
      : role === "owner" ? "Owner demo account" : "Admin demo account";
    await page.getByLabel(accountLabel).selectOption(accountId);
  }
}

export async function captureViewportPair(page: Page, name: string) {
  mkdirSync(join(process.cwd(), "docs", "screenshots"), { recursive: true });
  for (const width of [1280, 360]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(150);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow, `horizontal scrolling at ${width}px on ${page.url()}`).toBe(false);
    await page.screenshot({
      path: join(process.cwd(), "docs", "screenshots", `${name}-${width}.png`),
      fullPage: true,
      animations: "disabled",
    });
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}
