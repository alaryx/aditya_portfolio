import { expect, test, type Page } from "@playwright/test";

const RAIL = 'nav[aria-label="Page sections"]';

/** Independent ground truth: the section containing the activation line (35% of the viewport), or the last at page end. */
async function expectedSection(page: Page) {
  return page.evaluate((rail) => {
    const ids = [...document.querySelectorAll(`${rail} a`)].map((a) => a.getAttribute("href")!.slice(1));
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) return ids.at(-1);
    let active = ids[0];
    for (const id of ids) {
      if (document.getElementById(id)!.getBoundingClientRect().top <= innerHeight * 0.35) active = id;
      else break;
    }
    return active;
  }, RAIL);
}

const shownSection = (page: Page) =>
  page.evaluate((rail) => document.querySelector(`${rail} a[aria-current="location"]`)?.getAttribute("href")?.slice(1), RAIL);

test.describe("homepage section instrument", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("stays in sync with the visible section while scrolling both ways", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(RAIL)).toBeVisible();
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (const f of [0.15, 0.9, 0.3, 0.6, 0.05, 1, 0.45]) {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), Math.round(height * f));
      await expect.poll(() => shownSection(page)).toBe(await expectedSection(page));
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    for (let i = 0; i < 10; i++) {
      await page.mouse.wheel(0, 650);
      await expect.poll(() => shownSection(page)).toBe(await expectedSection(page));
    }
  });

  test("clicking a point navigates there without flashing intermediate sections", async ({ page }) => {
    await page.goto("/");
    await page.evaluate((rail) => {
      const w = window as unknown as { seen: string[] };
      w.seen = [];
      const t = setInterval(() => {
        const a = document.querySelector(`${rail} a[aria-current="location"]`)?.getAttribute("href") ?? "";
        if (w.seen.at(-1) !== a) w.seen.push(a);
      }, 25);
      setTimeout(() => clearInterval(t), 2500);
    }, RAIL);
    await page.locator(`${RAIL} a[href="#contact"]`).click();
    await page.waitForTimeout(2600);
    expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen)).toEqual(["#home", "#contact"]);
    await expect(page).toHaveURL(/#contact$/);
    await expect(page.locator("#contact")).toBeInViewport();
  });

  test("is keyboard operable and moves focus into the chosen section", async ({ page }) => {
    await page.goto("/");
    await page.locator(`${RAIL} a[href="#home"]`).focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(page.locator(`${RAIL} a[href="#experience"]`)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#experience")).toBeFocused();
    await expect.poll(() => shownSection(page)).toBe("experience");
  });

  test("the dock condenses after the hero", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".dock")).toHaveAttribute("data-state", "open-top");
    await page.evaluate(() => window.scrollTo({ top: 1400, behavior: "instant" }));
    await expect(page.locator(".dock")).toHaveAttribute("data-state", "docked");
  });

  test("experience facets are reachable without hover", async ({ page }) => {
    await page.goto("/#experience");
    await page.getByRole("tab", { name: "Stack" }).click();
    await expect(page.getByRole("tabpanel")).toContainText("MongoDB");
    await page.getByRole("tab", { name: "Stack" }).press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Ownership" })).toHaveAttribute("aria-selected", "true");
  });

  test("capability matrix pins a technology and shows where it was used", async ({ page }) => {
    await page.goto("/#capabilities");
    await page.getByRole("button", { name: /^MongoDB/ }).click();
    await expect(page.getByRole("button", { name: /^MongoDB/ })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("link", { name: "Open MongoDB" })).toBeVisible();
  });
});

test.describe("compact section control", () => {
  test("appears after the hero and navigates @mobile", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(RAIL)).toBeHidden();
    await page.evaluate(() => document.getElementById("experience")!.scrollIntoView({ behavior: "instant" }));
    const chip = page.getByRole("button", { name: /^Section \d of \d+: Experience/ });
    await expect(chip).toBeVisible();
    await chip.click();
    await page.getByRole("link", { name: /Capabilities/ }).last().click();
    await expect(page.getByRole("button", { name: /^Section \d of \d+: Capabilities/ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});
