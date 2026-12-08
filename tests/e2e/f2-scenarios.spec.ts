import { expect, test, type Page } from "@playwright/test";
import { captureViewportPair, resetDemoData, switchDemoRole } from "./helpers";

function collectBrowserErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`${page.url()}: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`${page.url()}: ${message.text()}`);
  });
  return errors;
}

async function submitListing(page: Page, name: string, description: string) {
  await page.goto("/dashboard/listings/new");
  await page.getByLabel("Listing name").fill(name);
  await page.getByLabel("Price per month (₱)").fill("5600");
  await page.getByLabel("Contact number").fill("09170000004");
  await page.getByLabel("Private", { exact: true }).check();
  await page.getByLabel("Description").fill(description);
  await page.getByRole("button", { name: "Publish listing" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.locator(".owner-listing-card").filter({ hasText: name })).toBeVisible();
}

test.describe.configure({ timeout: 120_000 });

test("S1 finds, compares, rates, reports, and maps listings", async ({ page }) => {
  const errors = collectBrowserErrors(page);
  await resetDemoData(page);

  await page.goto("/listings");
  await page.getByLabel("Search by name or street").fill("Casa Dela Rosa");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  const casaCard = page.locator(".listing-card").filter({ hasText: "Casa Dela Rosa" });
  await expect(casaCard).toBeVisible();
  await captureViewportPair(page, "s1-find-a-place-listings");

  await page.getByRole("button", { name: "Clear search" }).click();
  await page.getByLabel("Choose a street").selectOption("Peñafrancia Ave");
  await expect(page.locator(".filter-summary")).toContainText("Peñafrancia Ave");
  await page.getByLabel("Minimum").fill("3000");
  await page.getByLabel("Maximum").fill("12000");
  await expect(page.locator(".listing-card").first()).toBeVisible();
  await page.getByLabel("Wi-Fi", { exact: true }).check();
  await expect(page.locator(".filter-summary")).toContainText("Wi-Fi");
  await page.getByLabel("Available only", { exact: true }).check();
  await page.getByLabel("Sort listings").selectOption("price-asc");
  await expect(page.getByLabel("Sort listings")).toHaveValue("price-asc");
  await page.getByLabel("Active filters").getByRole("button", { name: "Clear all" }).click();
  await page.getByRole("button", { name: "Map", exact: true }).click();
  const map = page.locator(".sim-map");
  await expect(map).toBeVisible();
  const casaPin = map.locator('[data-sim-pin="true"][aria-label^="Casa Dela Rosa"]');
  await casaPin.locator("circle").click();
  const popup = page.locator(".sim-map-popup");
  await expect(popup).toContainText("View details");
  await expect(popup).toContainText(/\d+ m (N|NE|E|SE|S|SW|W|NW)/);
  await page.getByRole("button", { name: "List", exact: true }).click();

  await page.goto("/listings/ncf-nest");
  await page.getByRole("button", { name: "Rate this place" }).click();
  const ratingDialog = page.getByRole("dialog", { name: "Rate this place" });
  await ratingDialog.getByLabel("Optional comment").fill("A useful demo review.");
  await ratingDialog.getByRole("button", { name: "Save rating" }).click();
  await expect(page.getByRole("status")).toContainText("rating was saved");
  await expect(page.getByRole("button", { name: "Update your rating" })).toBeVisible();

  await page.getByRole("button", { name: "Report this listing" }).click();
  let reportDialog = page.getByRole("dialog", { name: "Report this listing" });
  await reportDialog.getByRole("radio", { name: "Fraudulent or scam" }).check();
  await reportDialog.getByRole("button", { name: "Submit report" }).click();
  await expect(page.getByRole("status")).toContainText("report was submitted");
  await page.getByRole("button", { name: "Report this listing" }).click();
  reportDialog = page.getByRole("dialog", { name: "Report this listing" });
  await expect(reportDialog.locator(".already-reported")).toContainText("already reported");
  await captureViewportPair(page, "s1-find-a-place-details");
  expect(errors).toEqual([]);
});

test("S2 sets preferences and posts, edits, and deletes a roommate listing", async ({ page }) => {
  const errors = collectBrowserErrors(page);
  await resetDemoData(page);

  await page.goto("/roommates/preferences");
  await page.getByRole("button", { name: "Save and view matches" }).click();
  await expect(page).toHaveURL(/\/roommates\/matches$/);
  await expect(page.getByRole("heading", { name: "Roommates who may fit" })).toBeVisible();
  const matches = page.locator(".match-card");
  await expect(matches.first()).toBeVisible();
  await expect(matches.first().locator(".match-chip").first()).toBeVisible();
  await matches.first().getByText("Why this match").click();
  await expect(matches.first().locator(".why-match-list")).toBeVisible();
  await captureViewportPair(page, "s2-find-a-roommate-matches");
  await matches.first().getByRole("link", { name: /View roommate listing/ }).click();
  await expect(page.getByRole("heading", { name: /Rosa|Mark|Charlie|Mia/ })).toBeVisible();
  await page.goto("/roommates");

  if (await page.getByRole("link", { name: "Edit my listing" }).count()) {
    await page.getByRole("link", { name: "Edit my listing" }).click();
    await page.getByRole("button", { name: "Delete listing" }).click();
    await page.getByRole("dialog", { name: "Delete roommate listing?" })
      .getByRole("button", { name: "Delete listing" }).click();
    await expect(page).toHaveURL(/\/roommates$/);
  }

  await page.goto("/roommates/new");
  await expect(page.getByRole("heading", { name: "Post a roommate listing" })).toBeVisible();
  await page.getByRole("button", { name: "Post listing" }).click();
  await expect(page.getByText("Add a short headline.")).toBeVisible();
  await page.getByLabel("Headline").fill("Looking for a quiet roommate");
  await page.getByLabel("Year").fill("2nd year");
  await page.getByLabel("Course").fill("Computer Science");
  await page.getByLabel("Minimum monthly budget (₱)").fill("3000");
  await page.getByLabel("Maximum monthly budget (₱)").fill("7000");
  await page.getByLabel("Contact detail (shown to students)").fill("Demo contact only");
  await page.getByLabel("About").fill("A quiet student looking for a tidy place.");
  await page.getByLabel("Peñafrancia Ave", { exact: true }).check();
  await page.getByRole("button", { name: "Post listing" }).click();
  await expect(page).toHaveURL(/\/roommates\/roommate-/);
  await page.goto("/roommates");
  await page.getByRole("link", { name: "Edit my listing" }).click();
  await expect(page.getByLabel("Headline")).toHaveValue("Looking for a quiet roommate");
  await page.getByLabel("Headline").fill("Looking for a tidy roommate");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(/\/roommates\/roommate-/);
  await page.goto("/roommates");
  await page.getByRole("link", { name: "Edit my listing" }).click();
  await expect(page.getByLabel("Headline")).toHaveValue("Looking for a tidy roommate");
  await page.getByRole("button", { name: "Delete listing" }).click();
  await page.getByRole("dialog", { name: "Delete roommate listing?" })
    .getByRole("button", { name: "Delete listing" }).click();
  await expect(page).toHaveURL(/\/roommates$/);
  expect(errors).toEqual([]);
});

test("S3 creates listings with and without photos, updates vacancy, flags, and removes", async ({ page }) => {
  const errors = collectBrowserErrors(page);
  await resetDemoData(page);
  await switchDemoRole(page, "owner");

  await page.goto("/dashboard/listings/new");
  await page.getByRole("button", { name: "Publish listing" }).click();
  await expect(page.locator(".form-error-banner")).toContainText("Please fix");
  await submitListing(page, "F2 room without photo", "A simple sample room near campus.");
  const plainCard = page.locator(".owner-listing-card").filter({ hasText: "F2 room without photo" });
  await plainCard.getByRole("link", { name: "Edit" }).click();
  await expect(page.getByRole("heading", { name: "Edit listing" })).toBeVisible();
  await page.getByLabel("Description").fill("Updated sample details without a photo.");
  await page.getByRole("button", { name: "Publish listing" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  const updatedCard = page.locator(".owner-listing-card").filter({ hasText: "F2 room without photo" });
  await updatedCard.getByRole("button", { name: "Update vacancy" }).click();
  await page.getByRole("dialog", { name: /Update vacancy/ }).getByRole("button", { name: "Full" }).click();
  await expect(updatedCard).toContainText("Full");

  await page.goto("/dashboard/listings/new");
  await page.getByLabel("Listing name").fill("F2 pay first room");
  await page.getByLabel("Price per month (₱)").fill("6400");
  await page.getByLabel("Contact number").fill("09170000005");
  await page.getByLabel("Private", { exact: true }).check();
  await page.getByLabel("Description").fill("Pay first through GCash before viewing.");
  const pngBytes = await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 2;
    canvas.height = 2;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is unavailable.");
    context.fillStyle = "#2f7d4a";
    context.fillRect(0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Unable to create test photo.")), "image/png");
    });
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
  await page.locator("#listing-photo").setInputFiles({
    name: "sample.png",
    mimeType: "image/png",
    buffer: Buffer.from(pngBytes),
  });
  await expect(page.locator(".listing-photo-editor")).toBeVisible();
  await page.getByRole("button", { name: "Publish listing" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.locator(".toast")).toContainText("flagged for review");
  await expect(page.locator(".owner-listing-card").filter({ hasText: "F2 pay first room" })).toBeVisible();
  await captureViewportPair(page, "s3-owner-listings");

  await switchDemoRole(page, "student");
  await page.goto("/listings?q=F2+room+without+photo");
  await expect(page.locator(".listing-card").filter({ hasText: "F2 room without photo" })).toBeVisible();
  await switchDemoRole(page, "admin");
  await page.goto("/admin/queue");
  await page.getByRole("button", { name: "System flags" }).click();
  const flaggedRow = page.locator("tr").filter({ hasText: "F2 pay first room" });
  await expect(flaggedRow).toContainText("System flag");

  await switchDemoRole(page, "owner");
  await page.goto("/dashboard");
  const removeCard = page.locator(".owner-listing-card").filter({ hasText: "F2 room without photo" });
  await removeCard.getByRole("button", { name: "Remove" }).click();
  await page.getByRole("dialog", { name: "Remove this listing?" })
    .getByRole("button", { name: "Remove listing" }).click();
  await expect(page.locator(".owner-listing-card").filter({ hasText: "F2 room without photo" })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("F2-003/S4 reviews reports and flags, hides and restores listings, and suspends accounts", async ({ page }) => {
  const errors = collectBrowserErrors(page);
  await resetDemoData(page);

  await page.goto("/listings/ncf-nest");
  await page.getByRole("button", { name: "Report this listing" }).click();
  const reportDialog = page.getByRole("dialog", { name: "Report this listing" });
  await reportDialog.getByRole("radio", { name: "Fraudulent or scam" }).check();
  await reportDialog.getByRole("button", { name: "Submit report" }).click();
  await expect(page.getByRole("status")).toContainText("report was submitted");

  await switchDemoRole(page, "owner");
  await submitListing(page, "S4 flagged payment listing", "Pay first through GCash before viewing.");
  await switchDemoRole(page, "admin");
  await page.goto("/admin/queue");
  await page.getByRole("button", { name: "User reports" }).click();
  const reportRow = page.locator("tr").filter({ hasText: "Casa Dela Rosa" });
  await expect(reportRow).toBeVisible();
  await reportRow.getByRole("link", { name: "Review" }).click();
  await page.getByRole("radio", { name: "Hide listing" }).check();
  await page.getByLabel("Required note").fill("Temporarily hidden while the demo report is reviewed.");
  await page.getByRole("button", { name: "Apply decision" }).click();
  await page.getByRole("dialog", { name: "Confirm moderation decision" })
    .getByRole("button", { name: "Confirm decision" }).click();
  await expect(page).toHaveURL(/\/admin\/queue$/);

  await switchDemoRole(page, "owner");
  await page.goto("/dashboard");
  const hiddenBanner = page.locator(".owner-listing-card").filter({ hasText: "Casa Dela Rosa" });
  await expect(hiddenBanner).toContainText("Hidden by an administrator");
  await expect(hiddenBanner).toContainText("Temporarily hidden while the demo report is reviewed.");
  await captureViewportPair(page, "s4-owner-hidden-listing");
  await switchDemoRole(page, "student");
  await page.goto("/listings?q=Casa+Dela+Rosa");
  await expect(page.locator(".listing-card").filter({ hasText: "Casa Dela Rosa" })).toHaveCount(0);

  await switchDemoRole(page, "admin");
  await page.goto("/admin/hidden");
  const hiddenCard = page.locator(".hidden-listing-card").filter({ hasText: "Casa Dela Rosa" });
  await hiddenCard.getByRole("button", { name: "Restore" }).click();
  await page.getByRole("dialog", { name: "Restore Casa Dela Rosa?" })
    .getByLabel("Required moderation note").fill("The report was reviewed; restoring the sample listing.");
  await page.getByRole("dialog", { name: "Restore Casa Dela Rosa?" })
    .getByRole("button", { name: "Restore listing" }).click();
  await expect(page.getByRole("status")).toContainText("restored");

  await page.goto("/admin/queue");
  await page.getByRole("button", { name: "System flags" }).click();
  const flagRow = page.locator("tr").filter({ hasText: "S4 flagged payment listing" });
  await expect(flagRow).toBeVisible();
  await flagRow.getByRole("link", { name: "Review" }).click();
  await page.getByRole("radio", { name: "Dismiss" }).check();
  await page.getByLabel("Required note").fill("Reviewed as a sample rule flag for this test.");
  await page.getByRole("button", { name: "Apply decision" }).click();
  await page.getByRole("dialog", { name: "Confirm moderation decision" })
    .getByRole("button", { name: "Confirm decision" }).click();

  await page.goto("/admin/accounts");
  const charlieRow = page.locator("tr").filter({ hasText: "Charlie" });
  await charlieRow.getByRole("button", { name: "Suspend" }).click();
  await page.getByLabel("Required moderation note").fill("Suspension behavior test.");
  await page.getByRole("dialog", { name: "Suspend Charlie?" }).getByRole("button", { name: "Confirm" }).click();
  await expect(page.locator("tr").filter({ hasText: "Charlie" })).toContainText("Suspended");

  await switchDemoRole(page, "student", "charlie");
  await page.goto("/listings");
  await expect(page.getByText(/account is suspended/i)).toBeVisible();
  await switchDemoRole(page, "admin");
  await page.goto("/admin/accounts");
  const suspendedCharlie = page.locator("tr").filter({ hasText: "Charlie" });
  await suspendedCharlie.getByRole("button", { name: "Reactivate" }).click();
  await page.getByLabel("Required moderation note").fill("Reactivation behavior test.");
  await page.getByRole("dialog", { name: "Reactivate Charlie?" }).getByRole("button", { name: "Confirm" }).click();
  await expect(page.locator("tr").filter({ hasText: "Charlie" })).toContainText("Active");

  await page.goto("/admin/log");
  await expect(page.getByRole("heading", { name: "Moderation log" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Edit" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Delete" })).toHaveCount(0);
  await page.goto("/admin/analytics");
  await expect(page.locator(".analytics-privacy-note")).toContainText("Groups with fewer than");
  await expect(page.getByRole("heading", { name: "Housing analytics" })).toBeVisible();
  await captureViewportPair(page, "s4-admin-analytics");
  await page.getByRole("button", { name: "Export summary" }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("dialog", { name: "Export summary" }).getByRole("button", { name: "Download CSV" }).click(),
  ]);
  const csv = await (await import("node:fs/promises")).readFile(await download.path() ?? "", "utf8");
  expect(csv).not.toContain("Charlie");
  expect(csv).not.toContain("0917");
  expect(errors).toEqual([]);
});

test("F2-004/S5 messages, automated reply, unread state, reporting, and thread access", async ({ page }) => {
  const errors = collectBrowserErrors(page);
  await resetDemoData(page);
  await page.goto("/messages/thread-charlie-tim");

  const composer = page.getByLabel("Write a message");
  await composer.fill("Is it available for viewing?");
  await composer.press("Enter");
  await expect(page.getByRole("status", { name: "Owner is typing" })).toBeVisible({ timeout: 5_000 });
  await expect(page.getByText("Demo: automated sample reply")).toBeVisible({ timeout: 8_000 });
  await expect(page.getByText(/available/i).last()).toBeVisible();
  await captureViewportPair(page, "s5-student-messages");

  await page.goto("/messages");
  await switchDemoRole(page, "owner");
  await page.goto("/messages");
  const casaConversation = page.locator(".message-listing-group")
    .filter({ hasText: "Casa Dela Rosa" }).locator(".conversation-card");
  await expect(casaConversation).toBeVisible();
  await expect(casaConversation.locator(".unread-dot")).toBeVisible();
  await casaConversation.click();
  await expect(page).toHaveURL(/\/messages\/thread-charlie-tim$/);
  await page.getByRole("button", { name: "Yes, it is available" }).click();
  await expect(page.getByText("Yes, it is available").last()).toBeVisible();

  await page.goto("/messages");
  await switchDemoRole(page, "student");
  await page.goto("/messages");
  const studentCasaConversation = page.locator(".message-listing-group")
    .filter({ hasText: "Casa Dela Rosa" }).locator(".conversation-card");
  await expect(studentCasaConversation.locator(".unread-dot")).toBeVisible();
  await studentCasaConversation.click();
  await page.getByRole("button", { name: "Report message from Tim" }).last().click();
  const messageReport = page.getByRole("dialog", { name: "Report message" });
  await messageReport.getByRole("button", { name: "Submit report" }).click();
  await expect(page.getByRole("status")).toContainText("Message report submitted");
  await captureViewportPair(page, "s5-student-reported-message");

  await switchDemoRole(page, "admin");
  await page.goto("/admin/queue");
  await page.getByRole("button", { name: "Messages" }).click();
  await expect(page.locator("tr").filter({ hasText: "Scam" })).toBeVisible();

  await switchDemoRole(page, "owner", "rosa");
  await page.goto("/messages/thread-charlie-tim");
  await expect(page.getByRole("heading", { name: "404", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "This page could not be found.", level: 2 })).toBeVisible();
  expect(errors).toEqual([]);
});
