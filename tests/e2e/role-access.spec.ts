import { expect, test } from "@playwright/test";
import { resetDemoData, switchDemoRole } from "./helpers";

const directRoutes = [
  "/",
  "/listings",
  "/listings/ncf-nest",
  "/compare?ids=ncf-nest,green-door",
  "/login",
  "/register",
  "/forgot-password",
  "/check-inbox",
  "/confirmed",
  "/messages",
  "/messages/thread-charlie-tim",
  "/notifications",
  "/privacy",
  "/profile",
  "/profile/edit",
  "/saved",
  "/roommates",
  "/roommates/preferences",
  "/roommates/matches",
  "/roommates/new",
  "/roommates/charlie-roommate",
  "/roommates/charlie-roommate/edit",
  "/dashboard",
  "/dashboard/listings/new",
  "/dashboard/listings/ncf-nest/edit",
  "/demo/outbox",
  "/admin/accounts",
  "/admin/analytics",
  "/admin/hidden",
  "/admin/log",
  "/admin/queue",
  "/admin/queue/report-demo-payment-first",
];

test("role access matrix renders each direct route and enforces protected areas", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await resetDemoData(page);

  for (const [role, accountId] of [
    ["student", "charlie"],
    ["owner", "tim"],
    ["admin", "ava"],
  ] as const) {
    await switchDemoRole(page, role, accountId);
    for (const route of directRoutes) {
      await page.goto(route);
      await expect(page.locator("body"), `${role} could not render ${route}`).toContainText(/\S/);
    }
  }

  await switchDemoRole(page, "student", "charlie");
  await page.goto("/admin/queue");
  await expect(page.getByText("Administrator tools are for admins only.")).toBeVisible();
  await page.goto("/dashboard");
  await expect(page.getByText("Switch to Owner to manage listings.")).toBeVisible();

  await switchDemoRole(page, "owner", "tim");
  await page.goto("/roommates");
  await expect(page.getByText("Roommate listings are visible to students only.")).toBeVisible();
  await expect(page.getByText("Juana")).toHaveCount(0);
  await page.goto("/dashboard/listings/rosa-liboton-home/edit");
  await expect(page.getByText("You can only edit a listing owned by this demo account.")).toBeVisible();

  await switchDemoRole(page, "student", "mark");
  for (const route of ["/", "/listings", "/messages", "/roommates", "/admin/queue", "/login"]) {
    await page.goto(route);
    await expect(page.getByRole("heading", { name: "Your account is suspended." })).toBeVisible();
  }

  await switchDemoRole(page, "owner", "rosa");
  await page.goto("/messages/thread-charlie-tim");
  await expect(page.getByRole("heading", { name: "404", level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});
