import { test, expect, type Page } from "@playwright/test";
import { mockArcadeService } from "./mockArcadeService";
import { mockTeacherAuth } from "./mockTeacherAuth";
async function login(page: Page, username = "fox") {
  await page.getByLabel("Username", { exact: true }).fill(username);
  await page.getByLabel("Password", { exact: true }).fill("classroom123");
  await page.getByRole("button", { name: "Sign in to play" }).click();
  await expect(page.locator("iframe")).toBeVisible();
  await expect(
    page.frameLocator("iframe").locator("#collection-title"),
  ).toBeVisible();
}
test("four imported games run and each child keeps separate saved mastery", async ({
  page,
}) => {
  await mockArcadeService(page);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/arcade");
  await expect(page.locator("iframe")).toHaveCount(0);
  await login(page);
  const f = page.frameLocator("iframe");
  for (const id of ["play", "race", "pinball", "farm"]) {
    await f.locator(`a.card[href="#${id}"]`).click();
    await expect(f.locator("#" + id)).toBeVisible();
    if (id !== "farm") await f.locator(`#${id} a.back`).click();
  }
  const question = (await f.locator("#farm-question").textContent())!;
  const numbers = question.match(/\d+/g)!.map(Number);
  for (const digit of String(numbers[0] * numbers[1]))
    await f
      .locator("#farm-keypad")
      .getByRole("button", { name: digit, exact: true })
      .click();
  await f.locator("#farm-check").click();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const saved = JSON.parse(
          localStorage.getItem("mock-state:fox") || "{}",
        );
        const farm = JSON.parse(
          saved.state?.["multiply-arcade-farm-v1"] || "{}",
        );
        return Object.values(farm.fast || {}).some((v) => Number(v) > 0);
      }),
    )
    .toBe(true);
  await f.locator("#farm a.back").click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await login(page, "owl");
  const owl = await f
    .locator("body")
    .evaluate(() =>
      JSON.parse(localStorage.getItem("multiply-arcade-farm-v1") || "{}"),
    );
  expect(Object.keys(owl.fast || {})).toHaveLength(0);
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await login(page, "fox");
  const fox = await f
    .locator("body")
    .evaluate(() =>
      JSON.parse(localStorage.getItem("multiply-arcade-farm-v1") || "{}"),
    );
  expect(Object.values(fox.fast).some((v) => Number(v) > 0)).toBe(true);
  expect(errors).toEqual([]);
});
test("finished-game results feed separate best-score boards and failed submissions retry", async ({
  page,
}) => {
  await mockArcadeService(page);
  await page.goto("/arcade");
  await login(page);
  const f = page.frameLocator("iframe");
  await f.locator("body").evaluate(() => {
    (window as any).classroomResult("earth", 100, "2");
    (window as any).classroomResult("earth", 300, "2");
    (window as any).classroomResult("earth", 200, "2");
  });
  await page.getByLabel("Times tables", { exact: true }).selectOption("2");
  await page.getByRole("button", { name: "Refresh scores" }).click();
  await expect(page.locator(".score-list")).toContainText("300");
  await expect(page.locator(".score-list")).toContainText("littlefox (you)");
  await page.evaluate(() => localStorage.setItem("mock-scoreFail", "yes"));
  await f
    .locator("body")
    .evaluate(() => (window as any).classroomResult("pinball", 500, "2"));
  await expect(
    page.getByText("Scores are waiting to sync:", { exact: false }),
  ).toBeVisible();
  await page.evaluate(() => localStorage.removeItem("mock-scoreFail"));
  await page.getByRole("button", { name: "Retry score sync" }).click();
  await page.getByLabel("Game", { exact: true }).selectOption("pinball");
  await page.getByLabel("Times tables", { exact: true }).selectOption("2");
  await expect(page.locator(".score-list")).toContainText("500");
  await page.evaluate(() =>
    window.postMessage(
      {
        source: "classroom-arcade",
        type: "result",
        game: "earth",
        value: 999999,
        board: "2",
      },
      location.origin,
    ),
  );
  await page.getByLabel("Game", { exact: true }).selectOption("earth");
  await page.getByLabel("Times tables", { exact: true }).selectOption("2");
  await expect(page.locator(".score-list")).not.toContainText("999,999");
});
test("failed profile loads and inactive students never open the games", async ({
  page,
}) => {
  await mockArcadeService(page);
  await page.goto("/arcade");
  await page.evaluate(() => localStorage.setItem("mock-deny", "yes"));
  await page.getByLabel("Username", { exact: true }).fill("fox");
  await page.getByLabel("Password", { exact: true }).fill("classroom123");
  await page.getByRole("button", { name: "Sign in to play" }).click();
  await expect(page.getByRole("alert")).toContainText("database access");
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.evaluate(() => localStorage.removeItem("mock-deny"));
  await page.getByRole("button", { name: "Retry profile" }).click();
  await expect(page.locator("iframe")).toBeVisible();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page.getByLabel("Username", { exact: true }).fill("inactive");
  await page.getByLabel("Password", { exact: true }).fill("classroom123");
  await page.getByRole("button", { name: "Sign in to play" }).click();
  await expect(page.getByRole("alert")).toContainText("active student");
  await expect(page.locator("iframe")).toHaveCount(0);
});
test("teacher can provision and deactivate usernames without a public signup form", async ({
  page,
}) => {
  await mockTeacherAuth(page, "andrewpcarlson85@gmail.com");
  await mockArcadeService(page);
  await page.goto("/teacher");
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await page.getByLabel("New student username").fill("newexplorer");
  await page.getByLabel("Student password").fill("strongpassword123");
  await page.getByRole("button", { name: "Create student profile" }).click();
  await expect(
    page.getByText("Created newexplorer.", { exact: false }),
  ).toBeVisible();
  const row = page
    .locator(".roster-list li")
    .filter({ hasText: "newexplorer" });
  await row.getByRole("button", { name: "Deactivate", exact: true }).click();
  await expect(row).toContainText("Inactive");
});
for (const width of [360, 390, 768, 1440])
  test(`arcade and scoreboard fit ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await mockArcadeService(page);
    await page.goto("/arcade");
    await login(page);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const f = page.frameLocator("iframe");
    expect(
      await f
        .locator("body")
        .evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/arcade-${width}.png`,
      fullPage: true,
    });
  });

test("game save failures keep a student-scoped backup and retry", async ({
  page,
}) => {
  await mockArcadeService(page);
  await page.goto("/arcade");
  await login(page);
  await page.evaluate(() => localStorage.setItem("mock-saveFail", "yes"));
  await page
    .frameLocator("iframe")
    .locator("body")
    .evaluate(() => localStorage.setItem("multiply-arcade-tables", "[2,3]"));
  await expect(
    page.getByText("Game changes are waiting to sync.", { exact: false }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("mca-arcade-pending:fox") || "{}")
          .state["multiply-arcade-tables"],
    ),
  ).toBe("[2,3]");
  await page.evaluate(() => localStorage.removeItem("mock-saveFail"));
  await page.getByRole("button", { name: "Retry save", exact: true }).click();
  await expect(
    page.getByText("Saved to your profile.", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("mock-state:fox") || "{}").state[
          "multiply-arcade-tables"
        ],
    ),
  ).toBe("[2,3]");
});
