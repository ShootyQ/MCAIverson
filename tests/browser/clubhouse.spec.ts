import { mockUnhomework } from "./mockUnhomework";
import { mockArcadeService } from "./mockArcadeService";
import { mockTeacherAuth } from "./mockTeacherAuth";
import { test, expect } from "@playwright/test";
test("weekly practice, undo, persistence, history, profiles and reset", async ({
  page,
}) => {
  await mockArcadeService(page);
  await mockUnhomework(page, "fox");
  await page.goto("/");
  await page
    .getByRole("button", { name: "I did this", exact: true })
    .first()
    .click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Did it! Undo" })).toHaveCount(
    1,
  );
  await page.getByLabel("Choose week").selectOption("2026-11-30");
  await expect(page.getByRole("button", { name: "Did it! Undo" })).toHaveCount(
    0,
  );
  await page.getByLabel("Choose week").selectOption("2026-12-07");
  await page.getByRole("button", { name: "Hide some words" }).click();
  await page.getByRole("button", { name: "I finished practicing" }).click();
  await expect(
    page.getByRole("button", { name: "✓ Practice recorded" }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Reveal verse" }).click();
  await page.getByRole("button", { name: "Practice spelling" }).click();
  for (const word of [
    "Trust",
    "School",
    "Farther",
    "Keep",
    "Tree",
    "Never",
    "Start",
    "City",
  ]) {
    await page.getByLabel("Type the whole word").fill(word);
    await page.getByRole("button", { name: "Check word" }).click();
    await expect(page.getByText("You got it!", { exact: true })).toBeVisible();
    await page
      .getByRole("button", {
        name: word === "City" ? "Finish practice" : "Next word",
      })
      .click();
  }
  await expect(page.getByText("8 of 8 words correct.")).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await page.getByLabel("Type the whole word").fill("wrong");
  await page.getByRole("button", { name: "Check word" }).click();
  await expect(
    page.getByText("Keep growing! The word is “Trust”."),
  ).toBeVisible();
  await page.getByRole("link", { name: "My Learning", exact: true }).click();
  await expect(page.getByText("8/8 correct", { exact: false })).toBeVisible();
  await expect(
    page.getByText("Your next adventure is waiting.", { exact: false }),
  ).toBeVisible();
  await page.getByLabel("Demo student").selectOption("river");
  await expect(
    page.getByText("No spelling sessions yet.", { exact: false }),
  ).toBeVisible();
  await page.getByLabel("Demo student").selectOption("robin");
  await page.getByRole("button", { name: "Reset demo progress" }).click();
  await expect(
    page.getByText("No spelling sessions yet.", { exact: false }),
  ).toBeVisible();
  await page.getByRole("link", { name: "This Week", exact: true }).click();
  await expect(page.getByRole("button", { name: "Did it! Undo" })).toHaveCount(
    1,
  );
  await page.getByRole("button", { name: "Red Group", exact: true }).click();
  await expect(
    page.locator(".word-list > span").filter({ hasText: "Describe" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Did it! Undo" }).click();
  await expect(page.getByRole("button", { name: "Did it! Undo" })).toHaveCount(
    0,
  );
});
test("routes, external resources and teacher filters", async ({ page }) => {
  await mockTeacherAuth(page, "andrewpcarlson85@gmail.com");
  await mockArcadeService(page);
  await page.goto("/learn");
  await page.getByLabel("Subject").selectOption("Reading");
  await expect(page.getByRole("link", { name: /Epic!/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /IXL/ })).toHaveCount(0);
  await page.goto("/families");
  await expect(page.getByRole("link", { name: /Email Mrs/ })).toHaveAttribute(
    "href",
    "mailto:jiverson@minnetonkachristian.com",
  );
  await page.goto("/teacher");
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await page
    .getByText("Weekly progress demo · fictional students", { exact: true })
    .click();
  await expect(page.getByRole("button", { name: /Robin/ })).toBeVisible();
  await page.getByRole("button", { name: "4th grade", exact: true }).click();
  await page.getByRole("button", { name: /River/ }).click();
  await expect(
    page.getByRole("heading", { name: "River’s trail · sample profile" }),
  ).toBeVisible();
  await page.goto("/missing");
  await expect(
    page.getByRole("link", { name: "Back to this week" }),
  ).toBeVisible();
});
for (const width of [360, 390, 768, 1440]) {
  test(`responsive routes at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/learn", "/progress", "/families", "/teacher"]) {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
    }
    await page.goto("/");
    if (width < 601) {
      await page.getByRole("button", { name: "Toggle navigation" }).click();
      await page.getByRole("link", { name: "Families", exact: true }).click();
      await expect(
        page.getByRole("heading", { name: "Hello, families." }),
      ).toBeVisible();
    }
    await page.goto("/");
    await page.screenshot({
      path: `test-results/clubhouse-${width}.png`,
      fullPage: true,
    });
  });
}
