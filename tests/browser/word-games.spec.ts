import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mockArcadeService } from "./mockArcadeService";
import { mockTeacherAuth } from "./mockTeacherAuth";
import { meaningFor } from "../../src/wordVocabulary";
import { spellingLists } from "../../src/spellingLists";
async function open(page: Page, signedIn = false) {
  await mockArcadeService(page);
  if (signedIn)
    await page.addInitScript(() =>
      sessionStorage.setItem("mock-student", JSON.stringify({ uid: "fox" })),
    );
  await page.goto("/word-play");
  await expect(
    page.getByRole("button", { name: "Play Word Detective", exact: true }),
  ).toBeEnabled();
}
function clueWord(clue: string) {
  return spellingLists[0].groups.blue.find((w) => meaningFor(w) === clue)!;
}
async function solveDetective(page: Page, wrong = false) {
  const word = clueWord((await page.locator(".word-clue").textContent())!);
  await page
    .locator(".word-choices")
    .getByRole("button", { name: new RegExp(`^${word}$`, "i") })
    .click();
  await page.getByRole("button", { name: "Hide word & spell" }).click();
  await page
    .getByLabel("Spell the word", { exact: true })
    .fill(wrong ? "nope" : word);
  await page
    .getByRole("button", { name: "Check spelling", exact: true })
    .click();
  return word;
}
test("detective uses meaning clues, hides the word for spelling, saves once, and reports to teacher", async ({
  page,
}) => {
  await open(page, true);
  await page
    .getByRole("button", { name: "Play Word Detective", exact: true })
    .click();
  for (let i = 0; i < 8; i++) {
    await solveDetective(page, i === 0);
    await expect(
      page.getByText("Saved to your profile.", { exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", {
        name: i === 7 ? "See my results" : "Next word",
        exact: true,
      })
      .click();
  }
  await expect(
    page.getByText("7 of 8 spelled correctly without a hint.", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("mock-words:fox") || "[]").length,
    ),
  ).toBe(8);
  await mockTeacherAuth(page, "andrewpcarlson85@gmail.com");
  await page.goto("/teacher");
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await page.goto("/teacher/students/fox/words");
  await expect(page.locator(".teacher-word-results")).toContainText(
    "8 words practiced",
  );
  await page.getByText("View practiced words", { exact: true }).click();
  await expect(page.locator(".teacher-word-results")).toContainText(
    "Review spelling",
  );
});
test("letter garden supports duplicate letters, undo, hints and a failed save retry without duplicate credit", async ({
  page,
}) => {
  await open(page, true);
  await page
    .getByRole("button", { name: "Play Letter Garden", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Show the word", exact: true })
    .click();
  const word = (await page
    .locator(".word-challenge p strong")
    .textContent())!.toLowerCase();
  const tiles = page.locator(".letter-tile");
  await tiles.first().click();
  await page.getByRole("button", { name: "Undo letter", exact: true }).click();
  await expect(
    page.getByRole("status", { name: "Your assembled word" }),
  ).toHaveText("Your word goes here");
  for (const letter of word)
    await tiles
      .filter({ hasText: new RegExp(`^${letter}$`) })
      .and(page.locator(":enabled"))
      .first()
      .click();
  await page.evaluate(() => localStorage.setItem("mock-wordFail", "yes"));
  await page
    .getByRole("button", { name: "Plant my word", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "Could not save this word",
  );
  await expect(
    page.getByRole("button", { name: "Next word", exact: true }),
  ).toBeDisabled();
  await page.evaluate(() => localStorage.removeItem("mock-wordFail"));
  await page
    .getByRole("button", { name: "Retry word save", exact: true })
    .click();
  await expect(
    page.getByText("Saved to your profile.", { exact: true }),
  ).toBeVisible();
  const rows = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("mock-words:fox") || "[]"),
  );
  expect(rows).toHaveLength(1);
  expect(rows[0].assisted).toBe(true);
  expect(rows[0].spellingCorrect).toBe(true);
});
test("guest games, past lists, bonus groups and no-word weeks behave honestly", async ({
  page,
}) => {
  await open(page);
  await expect(
    page.getByText("Try a practice round", { exact: true }),
  ).toBeVisible();
  await page
    .getByLabel("Game word list", { exact: true })
    .selectOption("2026-27-week-8");
  await expect(
    page.getByRole("button", { name: "Play Letter Garden", exact: true }),
  ).toBeDisabled();
  await page
    .getByLabel("Game word list", { exact: true })
    .selectOption("2026-27-week-7");
  await page.getByRole("button", { name: "Red Group", exact: true }).click();
  await page.getByLabel("Include bonus words", { exact: true }).check();
  await expect(page.locator(".word-list-caption")).toContainText("10 words");
  await page
    .getByRole("button", { name: "Play Letter Garden", exact: true })
    .click();
  await page
    .getByRole("button", { name: "First letter hint", exact: true })
    .click();
  await expect(page.locator(".word-clue")).toBeVisible();
  await page
    .getByRole("button", { name: "Back to word games", exact: true })
    .click();
  expect(
    await page.evaluate(() => localStorage.getItem("mock-words:fox")),
  ).toBeNull();
});
for (const width of [360, 768, 1440])
  test(`word games fit ${width}px and pass automated accessibility checks`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await open(page);
    for (const game of ["Word Detective", "Letter Garden"]) {
      await page
        .getByRole("button", { name: `Play ${game}`, exact: true })
        .click();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(
        results.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => n.target),
        })),
      ).toEqual([]);
      await page.screenshot({
        path: `test-results/word-${game}-${width}.png`,
        fullPage: true,
      });
      await page
        .getByRole("button", { name: "Back to word games", exact: true })
        .click();
    }
  });

test("switching accounts closes a round and keeps word history private", async ({
  page,
}) => {
  await open(page, true);
  await page
    .getByRole("button", { name: "Play Word Detective", exact: true })
    .click();
  await solveDetective(page);
  await expect(
    page.getByText("Saved to your profile.", { exact: true }),
  ).toBeVisible();
  await page.evaluate(() => {
    sessionStorage.setItem("mock-student", JSON.stringify({ uid: "owl" }));
    window.dispatchEvent(new Event("mock-auth-changed"));
  });
  await expect(page.locator(".word-account")).toContainText("wiseowl");
  await expect(page.locator(".word-round")).toHaveCount(0);
  await expect(
    page.getByText("No spelling game practice saved yet.", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("mock-words:owl")),
  ).toBeNull();
});
