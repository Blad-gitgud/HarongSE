# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: role-access.spec.ts >> role access matrix renders each direct route and enforces protected areas
- Location: tests\e2e\role-access.spec.ts:39:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Owner accounts only.')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText('Owner accounts only.') with timeout 5000ms
  - waiting for getByText('Owner accounts only.')

```

```yaml
- complementary "Demo controls":
  - paragraph: Demo mode · Sample data only
  - text: View as
  - combobox "View as":
    - option "Student" [selected]
    - option "Owner"
    - option "Admin"
  - text: Account
  - combobox "Student demo account":
    - option "Charlie" [selected]
    - option "Mark (suspended)"
  - link "Email outbox":
    - /url: /demo/outbox
  - button "Demo guide"
  - button "Reset demo data"
- banner:
  - link "Harong home":
    - /url: /
    - text: HARONG.
  - navigation "Main navigation":
    - link "Browse":
      - /url: /listings
    - link "Saved":
      - /url: /saved
    - link "Roommates":
      - /url: /roommates
    - link "Messages 2 unread messages":
      - /url: /messages
      - text: Messages 2
    - link "Profile":
      - /url: /profile
  - link "Notifications":
    - /url: /notifications
  - img "student demo profile"
- main:
  - heading "Switch to Owner to manage listings." [level=2]
  - paragraph: Use the demo bar to switch to an owner account.
- contentinfo: Prototype with sample data
- alert
```

# Test source

```ts
  1  | import { expect, test } from "@playwright/test";
  2  | import { resetDemoData, switchDemoRole } from "./helpers";
  3  | 
  4  | const directRoutes = [
  5  |   "/",
  6  |   "/listings",
  7  |   "/listings/ncf-nest",
  8  |   "/compare?ids=ncf-nest,green-door",
  9  |   "/login",
  10 |   "/register",
  11 |   "/forgot-password",
  12 |   "/check-inbox",
  13 |   "/confirmed",
  14 |   "/messages",
  15 |   "/messages/thread-charlie-tim",
  16 |   "/notifications",
  17 |   "/privacy",
  18 |   "/profile",
  19 |   "/profile/edit",
  20 |   "/saved",
  21 |   "/roommates",
  22 |   "/roommates/preferences",
  23 |   "/roommates/matches",
  24 |   "/roommates/new",
  25 |   "/roommates/charlie-roommate",
  26 |   "/roommates/charlie-roommate/edit",
  27 |   "/dashboard",
  28 |   "/dashboard/listings/new",
  29 |   "/dashboard/listings/ncf-nest/edit",
  30 |   "/demo/outbox",
  31 |   "/admin/accounts",
  32 |   "/admin/analytics",
  33 |   "/admin/hidden",
  34 |   "/admin/log",
  35 |   "/admin/queue",
  36 |   "/admin/queue/report-demo-payment-first",
  37 | ];
  38 | 
  39 | test("role access matrix renders each direct route and enforces protected areas", async ({ page }) => {
  40 |   const errors: string[] = [];
  41 |   page.on("pageerror", (error) => errors.push(error.message));
  42 |   page.on("console", (message) => {
  43 |     if (message.type() === "error") errors.push(message.text());
  44 |   });
  45 |   await resetDemoData(page);
  46 | 
  47 |   for (const [role, accountId] of [
  48 |     ["student", "charlie"],
  49 |     ["owner", "tim"],
  50 |     ["admin", "ava"],
  51 |   ] as const) {
  52 |     await switchDemoRole(page, role, accountId);
  53 |     for (const route of directRoutes) {
  54 |       await page.goto(route);
  55 |       await expect(page.locator("body"), `${role} could not render ${route}`).toContainText(/\S/);
  56 |     }
  57 |   }
  58 | 
  59 |   await switchDemoRole(page, "student", "charlie");
  60 |   await page.goto("/admin/queue");
  61 |   await expect(page.getByText("Administrator tools are for admins only.")).toBeVisible();
  62 |   await page.goto("/dashboard");
> 63 |   await expect(page.getByText("Owner accounts only.")).toBeVisible();
     |                                                        ^ Error: expect(locator).toBeVisible() failed
  64 | 
  65 |   await switchDemoRole(page, "owner", "tim");
  66 |   await page.goto("/roommates");
  67 |   await expect(page.getByText("Roommate listings are visible to students only.")).toBeVisible();
  68 |   await expect(page.getByText("Juana")).toHaveCount(0);
  69 |   await page.goto("/dashboard/listings/rosa-liboton-home/edit");
  70 |   await expect(page.getByText("You can only edit a listing owned by this demo account.")).toBeVisible();
  71 | 
  72 |   await switchDemoRole(page, "student", "mark");
  73 |   for (const route of ["/", "/listings", "/messages", "/roommates", "/admin/queue", "/login"]) {
  74 |     await page.goto(route);
  75 |     await expect(page.getByRole("heading", { name: "Your account is suspended." })).toBeVisible();
  76 |   }
  77 | 
  78 |   await switchDemoRole(page, "owner", "rosa");
  79 |   await page.goto("/messages/thread-charlie-tim");
  80 |   await expect(page.getByRole("heading", { name: "404", level: 1 })).toBeVisible();
  81 |   expect(errors).toEqual([]);
  82 | });
  83 | 
```