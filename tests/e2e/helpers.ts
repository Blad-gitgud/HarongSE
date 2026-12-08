import { expect, type Page } from "@playwright/test";

export async function resetDemoData(page: Page) {
  await page.goto("/listings");
  await page.getByRole("button", { name: "Reset demo data" }).click();
  const dialog = page.getByRole("dialog", { name: "Reset demo data?" });
  await dialog.getByRole("button", { name: "Reset demo data" }).click();
  await expect(page.getByRole("status")).toContainText("Demo data reset");
}
