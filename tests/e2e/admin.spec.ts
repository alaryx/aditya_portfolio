import { expect, test, type Page } from "@playwright/test";

const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;

async function signIn(page: Page, next = "/admin") {
  await page.goto(`/admin/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(next);
}

test.describe("admin dashboard", () => {
  test.skip(!email || !password, "ADMIN_EMAIL / ADMIN_PASSWORD not set");

  test("unauthenticated visitors are sent to login", async ({ page }) => {
    await page.goto("/admin/projects");
    await expect(page).toHaveURL(/\/admin\/login\?next=/);
    await expect(page.getByRole("heading", { name: "Dashboard sign in" })).toBeVisible();
  });

  test("wrong password shows an error, right password signs in", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password").fill("definitely-not-the-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Email or password is incorrect.")).toBeVisible();
    await signIn(page);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/welcome back/i);
  });

  test("editing an achievement updates the public page", async ({ page }) => {
    await signIn(page, "/admin/achievements");
    const row = page.getByRole("row", { name: /AI Resume Analyzer/ });
    await row.getByRole("button", { name: "Edit" }).click();
    const desc = page.getByRole("textbox", { name: /^Description/ });
    await expect(desc).not.toHaveValue("");
    const original = await desc.inputValue();
    const stamp = ` [e2e ${Date.now()}]`;
    await desc.fill(original + stamp);
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText(/achievement saved/i)).toBeVisible();

    await page.goto("/achievements/smart-india-hackathon-2025");
    await expect(page.getByText(stamp.trim())).toBeVisible();

    // Restore.
    await page.goto("/admin/achievements");
    await page.getByRole("row", { name: /AI Resume Analyzer/ }).getByRole("button", { name: "Edit" }).click();
    await page.getByRole("textbox", { name: /^Description/ }).fill(original);
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText(/achievement saved/i)).toBeVisible();
  });

  test("project editor shows a live preview and protects drafts", async ({ page }) => {
    await signIn(page, "/admin/projects");
    await page.getByRole("link", { name: "New project" }).click();
    await page.getByRole("textbox", { name: /^Title/ }).fill("E2E Preview Project");
    await expect(page.getByRole("textbox", { name: /^Slug/ })).toHaveValue("e2e-preview-project");
    await expect(page.getByRole("complementary", { name: "Live preview" }).getByText("E2E Preview Project")).toBeVisible();
    // Required fields are enforced by the server.
    await page.getByRole("button", { name: "Create project" }).click();
    await expect(page.getByText(/some fields are invalid/i)).toBeVisible();
  });

  test("sign out ends the session", async ({ page }) => {
    await signIn(page);
    await page.getByRole("button", { expanded: false }).filter({ hasText: /^[A-Z]{1,2}$/ }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/admin\/login/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});
