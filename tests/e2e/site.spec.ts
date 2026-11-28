import { expect, test } from "@playwright/test";

test.describe("public site", () => {
  test("home renders the hero, the build animation and database content", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/digital/i);
    await expect(page.getByText("Hello, I'm Aditya Kumar Singh.")).toBeVisible();
    // The product preview assembles and the replay control is available.
    await expect(page.getByRole("button", { name: /replay build/i })).toBeVisible();
    await expect(page.getByRole("button", { name: "Design" })).toBeVisible();
    // Featured projects come from PostgreSQL.
    await expect(page.locator("#work").getByRole("link", { name: /SignBridge/ })).toBeVisible();
  });

  test("navigation dock reaches every global page", async ({ page }) => {
    await page.goto("/");
    for (const [label, path, heading] of [
      ["About", "/about", /more than just writing code/i],
      ["Experience", "/experience", /owning a product/i],
      ["Work", "/projects", /selected work/i],
      ["Skills", "/skills", /connected toolkit/i],
      ["Resume", "/resume", /aditya kumar singh/i],
    ] as const) {
      await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: label, exact: true }).click();
      await expect(page).toHaveURL(path);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(heading);
    }
  });

  test("projects can be filtered and searched, and open a case study", async ({ page }) => {
    await page.goto("/projects");
    await page.getByRole("button", { name: "Events" }).click();
    await expect(page).toHaveURL(/category=Events/);
    await expect(page.getByRole("link", { name: "Mayaverse" })).toBeVisible();
    await expect(page.getByRole("link", { name: "SignBridge" })).toHaveCount(0);

    await page.getByRole("button", { name: "Clear filters" }).click();
    await page.getByRole("searchbox", { name: "Search projects" }).fill("flask");
    await expect(page.getByRole("link", { name: "SignBridge" })).toBeVisible();
    await page.getByRole("link", { name: "SignBridge" }).click();

    await expect(page).toHaveURL("/projects/signbridge");
    await expect(page.getByRole("heading", { level: 1, name: "SignBridge" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /architecture/i })).toBeVisible();
    await expect(page.getByText("Data flow — SignBridge")).toBeVisible();
    await page.getByRole("link", { name: "All projects" }).click();
    await expect(page).toHaveURL("/projects");
  });

  test("skills link to their detail pages and related work", async ({ page }) => {
    await page.goto("/skills");
    await page.getByRole("button", { name: "MongoDB" }).click();
    await page.getByRole("link", { name: /open mongodb/i }).click();
    await expect(page).toHaveURL("/skills/mongodb");
    await expect(page.getByRole("heading", { level: 1, name: "MongoDB" })).toBeVisible();
    await expect(page.getByRole("link", { name: /full-stack developer intern/i })).toBeVisible();
  });

  test("command palette searches and navigates with the keyboard", async ({ page }) => {
    await page.goto("/");
    const box = page.getByRole("combobox");
    // Wait for hydration: open via the search button until the dialog responds.
    await expect(async () => {
      await page.getByRole("button", { name: "Search (Ctrl+K)" }).click();
      await expect(box).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 30_000 });
    // Keyboard shortcut toggles it closed and open again.
    await page.keyboard.press("Control+k");
    await expect(box).toHaveCount(0);
    await page.keyboard.press("Control+k");
    await expect(box).toBeFocused();
    await box.fill("Mayaverse");
    await expect(page.getByRole("option", { name: /mayaverse/i })).toBeVisible();
    await page.getByRole("option", { name: /mayaverse/i }).click();
    await expect(page).toHaveURL("/projects/mayaverse");
    await page.keyboard.press("Control+k");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: /search/i })).toHaveCount(0);
  });

  test("draft projects are not reachable", async ({ page }) => {
    await page.goto("/projects/ai-resume-analyzer");
    await expect(page.getByText(/didn.t make it from code to creation/i)).toBeVisible();
  });

  test("resume renders from the same records and offers print", async ({ page }) => {
    await page.goto("/resume");
    await expect(page.getByRole("heading", { level: 1, name: "Aditya Kumar Singh" })).toBeVisible();
    await expect(page.getByText("Capgemini Technology Services India Limited").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /print \/ save as pdf/i })).toBeVisible();
  });

  test("contact form validates, prefills from a project and stores the message", async ({ page }) => {
    await page.goto("/contact?project=mayaverse");
    await expect(page.getByLabel("Subject", { exact: true })).toHaveValue(/mayaverse/i);
    await expect(page.getByLabel(/related project/i)).toHaveValue("mayaverse");

    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByText("Please enter your name.")).toBeVisible();

    await page.getByLabel("Name", { exact: true }).fill("E2E Visitor");
    await page.getByLabel("Email", { exact: true }).fill("e2e@example.com");
    await page.getByLabel("Message", { exact: true }).fill("This is an end-to-end test of the contact form.");
    await page.waitForTimeout(2600); // minimum fill time (spam protection)
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByText("Message received.")).toBeVisible();
  });
});

test.describe("mobile", () => {
  test("mobile menu opens, navigates and closes @mobile", async ({ page }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Open menu" });
    await toggle.click();
    await expect(page.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
    await page.locator("#mobile-menu").getByRole("link", { name: "Resume" }).click();
    await expect(page).toHaveURL("/resume");
    await expect(page.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
