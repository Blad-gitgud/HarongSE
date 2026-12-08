import { expect, test } from "@playwright/test";
import { resetDemoData } from "./helpers";

test("F2-001 overlapping map labels do not block pin selection", async ({ page }) => {
  await resetDemoData(page);
  await page.goto(
    "/listings?min=3000&max=7000&street=Pe%C3%B1afrancia+Ave&facilities=Wi-Fi&availableOnly=true&sort=price-asc",
  );
  await page.getByRole("button", { name: "Map", exact: true }).click();

  const casaPin = page.locator('[data-sim-pin][aria-label^="Casa Dela Rosa"]');
  const nicoPin = page.locator('[data-sim-pin][aria-label^="Nico\'s Quiet Dorm"]');
  await expect(casaPin).toBeVisible();
  await expect(nicoPin).toBeVisible();

  await casaPin.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".sim-map-popup")).toContainText("Casa Dela Rosa");

  await nicoPin.locator("circle").click();
  await expect(page.locator(".sim-map-popup")).toContainText("Nico's Quiet Dorm");
});
