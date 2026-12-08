import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("pages meet automated WCAG AA checks", async ({ page }) => {
  for (const path of ["/", "/learn", "/progress", "/families", "/teacher"]) {
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    const issues = results.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => ({
        target: n.target,
        summary: n.failureSummary,
      })),
    }));
    expect(issues).toEqual([]);
  }
});

test("keyboard entry, mobile controls, and reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    ),
  ).toBe("auto");
  for (const name of ["Toggle navigation", "Blue Group", "Red Group"]) {
    const box = await page
      .getByRole("button", { name, exact: true })
      .boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }
  await page.getByRole("button", { name: "Toggle navigation" }).focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("link", { name: "Families", exact: true }),
  ).toBeVisible();
});
