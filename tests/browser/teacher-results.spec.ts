import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mockTeacherAuth } from "./mockTeacherAuth";
import { mockArcadeService } from "./mockArcadeService";
async function setup(page: Page) {
  await mockTeacherAuth(page, "andrewpcarlson85@gmail.com");
  await mockArcadeService(page);
  await page.goto("/teacher");
  await page.evaluate(() => {
    localStorage.setItem(
      "mock-state:fox",
      JSON.stringify({
        state: {
          "multiply-arcade-farm-v1": JSON.stringify({
            fast: { "2x3": 5, "2x4": 3 },
            rewards: 2,
          }),
          "multiply-arcade-progress-v1": JSON.stringify({
            "2x3": { independent: 2, practiced: 3 },
          }),
        },
        updatedAt: "2026-12-08T18:00:00Z",
      }),
    );
    localStorage.setItem(
      "mock-scores",
      JSON.stringify({
        earth: {
          uid: "fox",
          username: "littlefox",
          game: "earth",
          board: "2",
          value: 900,
          updatedAt: "2026-12-08T18:00:00Z",
        },
        trials: {
          uid: "fox",
          username: "littlefox",
          game: "trials",
          board: "2",
          value: 45678,
          updatedAt: "2026-12-08T18:00:00Z",
        },
      }),
    );
  });
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await expect(
    page.getByRole("heading", { name: "littlefox’s learning" }),
  ).toBeVisible();
}
test("teacher sees a student’s actual saved math details, bests, direct links, and empty states", async ({
  page,
}) => {
  await setup(page);
  const results = page.getByRole("article", { name: "littlefox results" });
  await expect(results.locator(".result-stats")).toContainText("1/144");
  await results.getByRole("button", { name: /^2s Farm/ }).click();
  await expect(
    results.getByRole("region", { name: "2 times table details" }),
  ).toContainText("2 × 3 = 6");
  await expect(results.locator(".student-best-list")).toContainText("900");
  await expect(results.locator(".student-best-list")).toContainText(
    "45.68 seconds",
  );
  await results.getByLabel("Filter game").selectOption("trials");
  await expect(results.locator(".student-best-list")).not.toContainText(
    "Earth Defense",
  );
  await page
    .getByRole("navigation", { name: "Student results navigation" })
    .getByRole("link", { name: /wiseowl/ })
    .click();
  await expect(page).toHaveURL(/teacher\/students\/owl$/);
  await expect(
    page.getByRole("article", { name: "wiseowl results" }),
  ).toContainText("No saved math practice yet");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "wiseowl’s learning" }),
  ).toBeVisible();
  await page.goto("/teacher/students/missing");
  await expect(
    page.getByRole("heading", { name: "Student profile not found" }),
  ).toBeVisible();
});
test("teacher results refresh, search and access errors are recoverable", async ({
  page,
}) => {
  await setup(page);
  await page.getByLabel("Find a student").fill("wise");
  await expect(
    page
      .getByRole("navigation", { name: "Student results navigation" })
      .getByRole("link"),
  ).toHaveCount(1);
  await page.getByLabel("Find a student").fill("");
  await page.evaluate(() => localStorage.setItem("mock-denyResults", "yes"));
  await page.getByRole("button", { name: "Refresh this student" }).click();
  await expect(
    page.getByRole("article", { name: "littlefox results" }).getByRole("alert"),
  ).toContainText("Could not load");
  await page.evaluate(() => localStorage.removeItem("mock-denyResults"));
  await page.getByRole("button", { name: "Refresh this student" }).click();
  await expect(
    page.getByRole("heading", { name: "Math games progress" }),
  ).toBeVisible();
});
for (const width of [360, 768, 1440])
  test(`teacher reports fit ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await setup(page);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    if (width === 360) {
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(
        result.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => n.target),
        })),
      ).toEqual([]);
    }
    await page.screenshot({
      path: `test-results/teacher-results-${width}.png`,
      fullPage: true,
    });
  });
