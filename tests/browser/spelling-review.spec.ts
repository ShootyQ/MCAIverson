import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("past lists and groups are searchable, bonuses stay separate, and no-word weeks cannot start a round", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Review past spelling lists" }).click();
  await expect(
    page.getByRole("heading", { name: "Spelling review", exact: true }),
  ).toBeVisible();
  await expect(
    page.locator(".review-selection .review-word-list"),
  ).toContainText("Country");
  await page.getByLabel("Review list").selectOption("2026-27-week-1");
  await expect(page.locator(".review-selection")).toContainText("Undo");
  await page.getByRole("button", { name: "Red Group", exact: true }).click();
  await expect(page.locator(".review-selection")).toContainText("Unknowing");
  await expect(page.locator(".bonus-words")).toContainText("Body");
  await page.getByLabel("Find a word or week").fill("Portable");
  await expect(page.locator(".archive-card")).toHaveCount(2);
  await page.getByLabel("Find a word or week").fill("");
  await page.getByLabel("Review list").selectOption("2026-27-week-8");
  await expect(page.locator(".review-selection")).toContainText(
    "No spelling words were assigned",
  );
  await expect(
    page.getByRole("button", { name: "Practice this list" }),
  ).toHaveCount(0);
  await page.getByLabel("Review list").selectOption("mixed");
  await page.getByRole("button", { name: "Practice this list" }).click();
  await expect(
    page.getByRole("region", { name: "Spelling practice" }),
  ).toContainText("WORD 1 OF 10");
});
test("review rounds cover words, score answers and retry missed words", async ({
  page,
}) => {
  await page.goto("/spelling?group=blue&list=2026-12-07");
  await page.getByRole("button", { name: "Practice this list" }).click();
  const words = [
    "Trust",
    "School",
    "Farther",
    "Keep",
    "Tree",
    "Never",
    "Start",
    "City",
  ];
  for (const [i, word] of words.entries()) {
    await expect(page.locator(".study-word")).toHaveText(word);
    await page.getByRole("button", { name: "Ready to spell" }).click();
    await page
      .getByLabel("Type the word", { exact: true })
      .fill(i === 0 ? "wrong" : word);
    await page.getByRole("button", { name: "Check word", exact: true }).click();
    await page
      .getByRole("button", {
        name: i === words.length - 1 ? "Finish review" : "Next word",
        exact: true,
      })
      .click();
  }
  await expect(page.locator(".review-finish")).toContainText("7 of 8");
  await page
    .getByRole("button", { name: "Practice these words again" })
    .click();
  await expect(page.locator(".study-word")).toHaveText("Trust");
  await page.getByRole("button", { name: "Ready to spell" }).click();
  await page.getByRole("button", { name: "Show the word" }).click();
  await page.getByLabel("Type the word", { exact: true }).fill("trust");
  await page.getByRole("button", { name: "Check word", exact: true }).click();
  await page.getByRole("button", { name: "Finish review" }).click();
  await expect(page.locator(".review-finish")).toContainText("0 of 1");
});
for (const width of [360, 768, 1440])
  test(`spelling archive fits ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/spelling");
    await expect(
      page.getByRole("heading", { name: "Spelling review", exact: true }),
    ).toBeVisible();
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
      path: `test-results/spelling-review-${width}.png`,
      fullPage: true,
    });
  });
