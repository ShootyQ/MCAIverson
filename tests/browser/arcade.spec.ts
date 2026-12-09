import { test, expect, type Page } from "@playwright/test";
import { mockArcadeService } from "./mockArcadeService";
import { mockTeacherAuth } from "./mockTeacherAuth";
async function login(page: Page, username = "fox") {
  await page.getByLabel("Username", { exact: true }).fill(username);
  await page.getByLabel("Password", { exact: true }).fill("classroom123");
  await page.getByRole("button", { name: "Sign in to play" }).click();
  await expect(
    page.getByRole("heading", { name: "Choose your math adventure." }),
  ).toBeVisible();
}
async function launch(page: Page, title: string) {
  await page
    .getByRole("button", { name: `Play ${title}`, exact: true })
    .click();
  await expect(page.locator(".classroom-game-loading")).toHaveCount(0);
  await expect(page.locator(".classroom-game-stage")).toBeVisible();
}
async function back(page: Page) {
  await page
    .getByRole("button", { name: "Back to games", exact: true })
    .click();
  await expect(page.locator(".classroom-game-stage")).toBeHidden();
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
    await launch(
      page,
      {
        play: "Earth Defense",
        race: "Fact Racers",
        pinball: "Number Pinball",
        farm: "Multiplication Farm",
      }[id]!,
    );
    await expect(f.locator("#" + id)).toBeVisible();
    if (id !== "farm") await back(page);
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
  await back(page);
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await login(page, "owl");
  await launch(page, "Multiplication Farm");
  const owl = await f
    .locator("body")
    .evaluate(() =>
      JSON.parse(localStorage.getItem("multiply-arcade-farm-v1") || "{}"),
    );
  expect(Object.keys(owl.fast || {})).toHaveLength(0);
  await back(page);
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await login(page, "fox");
  await launch(page, "Multiplication Farm");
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
  await launch(page, "Earth Defense");
  const f = page.frameLocator("iframe");
  await f.locator("body").evaluate(() => {
    (window as any).classroomResult("earth", 100, "2");
    (window as any).classroomResult("earth", 300, "2");
    (window as any).classroomResult("earth", 200, "2");
  });
  await back(page);
  await page.getByLabel("Times tables", { exact: true }).selectOption("2");
  await page.getByRole("button", { name: "Refresh scores" }).click();
  await expect(page.locator(".score-list")).toContainText("300");
  await expect(page.locator(".score-list")).toContainText("littlefox (you)");
  await page.evaluate(() => localStorage.setItem("mock-scoreFail", "yes"));
  await launch(page, "Number Pinball");
  await f
    .locator("body")
    .evaluate(() => (window as any).classroomResult("pinball", 500, "2"));
  await back(page);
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
  await expect(
    page.getByRole("heading", { name: "Choose your math adventure." }),
  ).toBeVisible();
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
  await page
    .getByRole("navigation", { name: "Teacher workspace" })
    .getByRole("link", { name: "Class management", exact: true })
    .click();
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
for (const [width, height] of [
  [320, 568],
  [390, 844],
  [768, 900],
  [1440, 900],
  [844, 390],
  [640, 360],
])
  test(`classroom games fit ${width}x${height} without nested scrolling`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await mockArcadeService(page);
    await page.goto("/arcade");
    await login(page);
    await expect(page.locator("iframe")).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/math-hub-${width}.png`,
      fullPage: true,
    });
    for (const [title, id] of [
      ["Earth Defense", "play"],
      ["Fact Racers", "race"],
      ["Multiplication Farm", "farm"],
      ["Number Pinball", "pinball"],
    ]) {
      await launch(page, title);
      const f = page.frameLocator("iframe");
      await expect(f.locator(`#${id}`)).toBeVisible();
      expect(
        await page.evaluate(() => document.getElementById("root")!.inert),
      ).toBe(true);
      const bounds = await f.locator(`#${id}`).evaluate((el) => ({
        scroll: el.scrollHeight,
        height: el.clientHeight,
        width: document.documentElement.scrollWidth,
        viewport: innerWidth,
        doc: document.documentElement.scrollHeight,
        vh: innerHeight,
      }));
      expect(bounds.width).toBeLessThanOrEqual(bounds.viewport);
      expect(bounds.doc).toBeLessThanOrEqual(bounds.vh);
      expect(bounds.scroll).toBeLessThanOrEqual(bounds.height);
      await page.screenshot({ path: `test-results/math-${id}-${width}.png` });
      await back(page);
      expect(
        await page.evaluate(() => document.getElementById("root")!.inert),
      ).toBe(false);
      await expect(
        page.getByRole("button", { name: `Play ${title}`, exact: true }),
      ).toBeFocused();
    }
  });

test("game save failures keep a student-scoped backup and retry", async ({
  page,
}) => {
  await mockArcadeService(page);
  await page.goto("/arcade");
  await login(page);
  await launch(page, "Earth Defense");
  await page.evaluate(() => localStorage.setItem("mock-saveFail", "yes"));
  await page
    .frameLocator("iframe")
    .locator("body")
    .evaluate(() => localStorage.setItem("multiply-arcade-tables", "[2,3]"));
  await back(page);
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

test("keyboard return pauses play, preserves the session, and restores focus", async ({
  page,
}) => {
  await mockArcadeService(page);
  await page.goto("/arcade");
  await login(page);
  await launch(page, "Multiplication Farm");
  const f = page.frameLocator("iframe");
  await f
    .locator("#farm-keypad")
    .getByRole("button", { name: "7", exact: true })
    .click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".classroom-game-stage")).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Play Multiplication Farm", exact: true }),
  ).toBeFocused();
  expect(await f.locator("body").evaluate(() => location.hash)).toBe("#hub");
  await launch(page, "Multiplication Farm");
  await expect(f.locator("#farm-answer")).toHaveText("7");
  await back(page);
  await page.getByText("Your math progress", { exact: true }).click();
  await expect(page.locator(".native-table-progress>div")).toHaveCount(12);
});

for (const table of [1, 6, 12])
  test(`farm shuffles complete ${table}s sets afresh without repeats`, async ({
    page,
  }) => {
    await page.addInitScript(() => {
      let seed = 8675309;
      Math.random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };
    });
    await mockArcadeService(page);
    await page.goto("/arcade");
    await page.evaluate((table) => {
      const fast: Record<string, number> = {};
      for (let a = 1; a < table; a++)
        for (let b = 1; b <= 12; b++) fast[`${a}x${b}`] = 5;
      localStorage.setItem(
        "mock-state:fox",
        JSON.stringify({
          revision: 0,
          state: {
            "multiply-arcade-farm-v1": JSON.stringify({ fast, rewards: 0 }),
          },
        }),
      );
    }, table);
    await login(page);
    await launch(page, "Multiplication Farm");
    const f = page.frameLocator("iframe");
    const rounds: number[][] = [];
    for (let round = 0; round < 2; round++) {
      const order: number[] = [];
      for (let turn = 0; turn < 12; turn++) {
        const text = (await f.locator("#farm-question").textContent())!;
        const [a, b] = text.match(/\d+/g)!.map(Number);
        expect(a).toBe(table);
        order.push(b);
        await f.locator("body").evaluate((_, answer) => {
          for (const digit of String(answer)) {
            const button = [
              ...document.querySelectorAll<HTMLButtonElement>(
                "#farm-keypad button",
              ),
            ].find((el) => el.textContent?.trim() === digit)!;
            button.click();
          }
          document.getElementById("farm-check")!.click();
        }, a * b);
      }
      expect([...order].sort((a, b) => a - b)).toEqual(
        Array.from({ length: 12 }, (_, i) => i + 1),
      );
      expect(order).not.toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
      rounds.push(order);
    }
    expect(rounds[1]).not.toEqual(rounds[0]);
    expect(rounds[1][0]).not.toBe(rounds[0][11]);
  });
