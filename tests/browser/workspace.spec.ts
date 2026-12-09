import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mockArcadeService } from "./mockArcadeService";
import { mockTeacherAuth } from "./mockTeacherAuth";
async function teacher(page: Page, path = "/teacher") {
  await mockArcadeService(page);
  await mockTeacherAuth(page, "andrewpcarlson85@gmail.com");
  await page.goto(path);
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}
async function signInStudent(page: Page) {
  await page.goto("/arcade");
  await page.getByLabel("Username", { exact: true }).fill("fox");
  await page.getByLabel("Password", { exact: true }).fill("classroom123");
  await page
    .getByRole("button", { name: "Sign in to play", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Choose your math adventure.",
      exact: true,
    }),
  ).toBeVisible();
}
async function answerFarm(page: Page, wrong = false) {
  await expect(page.locator(".classroom-game-loading")).toHaveCount(0);
  const frame = page.frameLocator("iframe");
  await expect(frame.locator("#farm-question")).toHaveText(/^\d+ × \d+ =/);
  const [a, b] = (await frame.locator("#farm-question").textContent())!
    .match(/\d+/g)!
    .map(Number);
  for (const digit of String(wrong ? 999 : a * b))
    await frame
      .locator("#farm-keypad")
      .getByRole("button", { name: digit, exact: true })
      .click();
  await frame.locator("#farm-check").click();
}
test("overview, student switching with tabs, assignments, management and mobile access are coherent", async ({
  page,
}) => {
  await teacher(page);
  await expect(
    page.getByRole("heading", { name: "Class overview", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".class-student-card")).toHaveCount(3);
  await page
    .getByRole("link", { name: "View littlefox learning", exact: true })
    .click();
  await page
    .getByRole("navigation", { name: "Student learning tabs" })
    .getByRole("link", { name: "Math", exact: true })
    .click();
  await page.getByRole("button", { name: /^2s Farm/ }).click();
  await page.getByLabel("Selected student").selectOption("owl");
  await expect(page).toHaveURL(/students\/owl\/math.*table=2/);
  await expect(
    page.getByRole("article", { name: "wiseowl results" }),
  ).toContainText("No saved math practice yet");
  await page
    .getByRole("navigation", { name: "Teacher workspace" })
    .getByRole("link", { name: "Class management", exact: true })
    .click();
  await expect(page.getByLabel("New student username")).toBeVisible();
  await expect(
    page.getByText("Weekly progress demo · fictional students"),
  ).toHaveCount(0);
});
test("teacher assigns optional targets and Farm counts new attempted facts with retry isolation", async ({
  page,
}) => {
  await teacher(page, "/teacher/assignments");
  await page
    .getByRole("button", { name: "Assign practice", exact: true })
    .click();
  await page
    .getByLabel("Assignment title", { exact: true })
    .fill("Practice twos");
  await page.getByLabel("Learning activity").selectOption("farm");
  const checks = page
    .getByRole("group", { name: "Times tables" })
    .getByRole("checkbox");
  for (let i = 0; i < 12; i++) if (i !== 1) await checks.nth(i).uncheck();
  await page
    .getByRole("group", { name: "Students", exact: true })
    .getByLabel("littlefox", { exact: true })
    .check();
  await page.getByLabel("Add a completion target").check();
  await page.getByLabel("Facts to answer").fill("2");
  await page.getByRole("button", { name: "Publish assignment" }).click();
  await expect(page.locator(".teacher-assignment-list")).toContainText(
    "Not started",
  );
  await signInStudent(page);
  await page
    .getByRole("button", { name: "Practice assignment", exact: true })
    .click();
  const f = page.frameLocator("iframe");
  await expect(f.locator("#farm")).toBeVisible();
  await expect(f.locator("#farm-question")).toHaveText(/^2 ×/);
  await expect(f.locator("#farm-progress-button")).toBeHidden();
  await page.evaluate(() => localStorage.setItem("mock-creditFail", "yes"));
  await answerFarm(page, true);
  await expect(page.locator(".classroom-game-stage")).toBeVisible();
  await page
    .getByRole("button", { name: "Back to games", exact: true })
    .click();
  await expect(
    page.getByText(/Assignment progress is waiting to sync/),
  ).toBeVisible();
  await page.evaluate(() => localStorage.removeItem("mock-creditFail"));
  await page.getByRole("button", { name: "Retry assignment sync" }).click();
  await expect(page.locator(".student-assignments")).toContainText("1/2");
  await page
    .getByRole("button", { name: "Practice assignment", exact: true })
    .click();
  await answerFarm(page);
  await page
    .getByRole("button", { name: "Back to games", exact: true })
    .click();
  await expect(page.locator(".student-assignments")).toContainText("Completed");
  await page
    .getByRole("button", { name: "Play Multiplication Farm", exact: true })
    .click();
  await answerFarm(page);
  await page
    .getByRole("button", { name: "Back to games", exact: true })
    .click();
  await expect(page.locator(".student-assignments")).toContainText("2/2");
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("mock-assignments:owl") || "[]").length,
    ),
  ).toBe(0);
});
test("whole class word assignment snapshots lists, accepts no target, and credits word practice", async ({
  page,
}) => {
  await teacher(page, "/teacher/assignments");
  await page
    .getByRole("button", { name: "Assign practice", exact: true })
    .click();
  await page.getByLabel("Learning activity").selectOption("garden");
  await page.getByRole("button", { name: "Select whole active class" }).click();
  await page.getByRole("button", { name: "Publish assignment" }).click();
  await expect(page.locator(".teacher-assignment-list")).toContainText(
    "no target",
  );
  const assigned = await page.evaluate(
    () => JSON.parse(localStorage.getItem("mock-assignments:fox") || "[]")[0],
  );
  expect(assigned.assignment.words.length).toBe(8);
  expect(assigned.assignment.target).toBeNull();
  await signInStudent(page);
  await page.goto("/word-play");
  await page
    .getByRole("button", { name: "Practice assignment", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Show the word", exact: true })
    .click();
  const word = (await page
    .locator(".word-challenge p")
    .filter({ hasText: "Study it:" })
    .locator("strong")
    .textContent())!.toLowerCase();
  for (const letter of word)
    await page
      .locator(".letter-tile:enabled")
      .filter({ hasText: new RegExp(`^${letter}$`) })
      .first()
      .click();
  await page.getByRole("button", { name: "Plant my word" }).click();
  await expect(
    page.getByText("Saved to your profile.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back to word games" }).click();
  await expect(page.locator(".student-assignments")).toContainText("Practiced");
});
for (const width of [360, 768, 1440])
  test(`workspace fits ${width}px and passes accessibility`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await teacher(page);
    for (const section of [
      "Class overview",
      "Students",
      "Assignments",
      "Learning modules",
      "Class management",
    ]) {
      if (width <= 600)
        await page
          .getByLabel("Teacher section", { exact: true })
          .selectOption({ label: section });
      else
        await page
          .getByRole("navigation", { name: "Teacher workspace" })
          .getByRole("link", { name: section, exact: true })
          .click();
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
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
    }
    await page.screenshot({
      path: `test-results/workspace-${width}.png`,
      fullPage: true,
    });
  });

test("published assignments allow detail edits, duplication, and archiving without rewriting settings", async ({
  page,
}) => {
  await teacher(page, "/teacher/assignments");
  await page
    .getByRole("button", { name: "Assign practice", exact: true })
    .click();
  await page.getByRole("button", { name: "Select whole active class" }).click();
  await page
    .getByLabel("Assignment title", { exact: true })
    .fill("A little practice");
  await page.getByRole("button", { name: "Publish assignment" }).click();
  await page
    .getByRole("button", { name: "Edit instructions or date", exact: true })
    .click();
  await page
    .getByLabel("Assignment instructions", { exact: true })
    .fill("Try your best.");
  await page.getByLabel("Due date", { exact: true }).fill("2026-12-11");
  await page.getByRole("button", { name: "Save assignment details" }).click();
  await expect(page.locator(".teacher-assignment-list")).toContainText(
    "Try your best.",
  );
  const fox = await page.evaluate(
    () => JSON.parse(localStorage.getItem("mock-assignments:fox") || "[]")[0],
  );
  const owl = await page.evaluate(
    () => JSON.parse(localStorage.getItem("mock-assignments:owl") || "[]")[0],
  );
  expect(fox.assignment.instructions).toBe(owl.assignment.instructions);
  expect(fox.assignment.target).toBeNull();
  await page.getByRole("link", { name: "Duplicate", exact: true }).click();
  await expect(
    page.getByLabel("Assignment title", { exact: true }),
  ).toHaveValue("A little practice (copy)");
  await page.getByRole("button", { name: "Close assignment form" }).click();
  await page
    .getByRole("button", { name: "Archive assignment", exact: true })
    .click();
  await expect(page.locator(".teacher-assignment-list")).toContainText(
    "ARCHIVED",
  );
});

test("assignment access errors stay distinct from zero and preserve other reports", async ({
  page,
}) => {
  await teacher(page);
  await page.evaluate(() => localStorage.setItem("mock-assignmentDeny", "yes"));
  await page.getByRole("button", { name: "Refresh classroom" }).click();
  await expect(page.locator(".workspace-stats")).toContainText(
    "Assignment access unavailable",
  );
  await expect(page.getByRole("alert")).toContainText(
    "Assignment access is not ready.",
  );
  await expect(page.locator(".class-overview-table")).toContainText(
    "0/144 Farm facts",
  );
  await page.evaluate(() => localStorage.removeItem("mock-assignmentDeny"));
  await page.getByRole("button", { name: "Refresh classroom" }).click();
  await expect(page.locator(".workspace-stats")).toContainText(
    "Assignment targets completed",
  );
});
