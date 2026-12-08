import { expect, test } from "@playwright/test";
import { resetDemoData } from "./helpers";

test("F2-002 newly submitted ratings show a valid date", async ({ page }) => {
  await resetDemoData(page);
  await page.goto("/listings/ncf-nest");
  await page.getByRole("button", { name: "Rate this place" }).click();
  await page.getByLabel("Optional comment").fill("F2-002 review date regression.");
  await page.getByRole("button", { name: "Save rating" }).click();

  const review = page.locator(".review-card").filter({ hasText: "F2-002 review date regression." });
  await expect(review.locator("time")).not.toHaveText("Invalid Date");
  await expect(review.locator("time")).toHaveText(/^[A-Z][a-z]{2} \d{4}$/);
});
