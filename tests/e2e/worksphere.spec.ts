import { expect, test } from "@playwright/test";

test.describe("WorkSphere End-to-End Flows (Assessment 12)", () => {
  test("redirects unauthenticated users from protected workspace to /login", async ({
    page,
  }) => {
    await page.goto("/workspace/manager");
    await expect(page).toHaveURL(/\/login/);
    await expect(
      page.getByRole("heading", { name: /Sign in to WorkSphere/i }),
    ).toBeVisible();
  });

  test("signs in as Project Manager, displays dashboard, and enforces RBAC boundary", async ({
    page,
  }) => {
    await page.goto("/login");

    await page.getByLabel(/Work Email/i).fill("manager@acme.dev");
    await page.getByLabel(/Password/i).fill("WorkSphere!Manager1");
    await page.getByRole("button", { name: /Sign in/i }).click();

    await expect(page).toHaveURL(/\/workspace\/manager/);
    await expect(
      page.getByRole("heading", { name: /Project Delivery Hub/i }),
    ).toBeVisible();
    await expect(page.getByText("Acme Cloud Corp").first()).toBeVisible();

    // Attempt to access Platform Admin route as Project Manager -> /unauthorized
    await page.goto("/workspace/admin");
    await expect(page).toHaveURL(/\/unauthorized/);
  });

  test("shows validation error on invalid login credentials", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel(/Work Email/i).fill("manager@acme.dev");
    await page.getByLabel(/Password/i).fill("WrongPassword!123");
    await page.getByRole("button", { name: /Sign in/i }).click();

    await expect(page.getByRole("alert").first()).toBeVisible();
  });
});
