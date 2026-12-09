import { test, expect, type Page } from "@playwright/test";
import { mockArcadeService } from "./mockArcadeService";
import { mockTeacherAuth } from "./mockTeacherAuth";
import { mockUnhomework } from "./mockUnhomework";
async function login(page: Page, username: string) {
  await page.getByLabel("Username", { exact: true }).fill(username);
  await page.getByLabel("Password", { exact: true }).fill("classroom123");
  await page.getByRole("button", { name: "Sign in to play" }).click();
  await expect(
    page.getByRole("heading", { name: "Choose your math adventure." }),
  ).toBeVisible();
  await page.getByRole("link", { name: "This Week", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "I did this", exact: true }).first(),
  ).toBeEnabled();
}
test("student marks persist separately and teacher sees each student’s saved choices", async ({
  page,
}) => {
  await mockArcadeService(page);
  await mockUnhomework(page);
  await mockTeacherAuth(page, "andrewpcarlson85@gmail.com");
  await page.goto("/arcade");
  await login(page, "fox");
  await page
    .getByRole("button", { name: "I did this", exact: true })
    .first()
    .click();
  await page
    .getByRole("button", { name: "I did this", exact: true })
    .nth(1)
    .click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Did it! Undo" })).toHaveCount(
    2,
  );
  await page.getByRole("link", { name: "Switch student", exact: true }).click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await login(page, "owl");
  await expect(page.getByRole("button", { name: "Did it! Undo" })).toHaveCount(
    0,
  );
  await page
    .getByRole("button", { name: "I did this", exact: true })
    .nth(1)
    .click();
  await page.goto("/teacher");
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await page
    .getByText("Un-homework completion by student", { exact: true })
    .click();
  await expect(
    page.getByRole("article", { name: "littlefox un-homework" }),
  ).toContainText("2 choices recorded");
  await expect(
    page.getByRole("article", { name: "wiseowl un-homework" }),
  ).toContainText("1 choice recorded");
  await expect(
    page
      .getByRole("article", { name: "littlefox un-homework" })
      .locator(".choice-done"),
  ).toHaveCount(2);
  await expect(
    page
      .getByRole("article", { name: "wiseowl un-homework" })
      .locator(".choice-done"),
  ).toHaveCount(1);
});
test("anonymous marks are disabled and failed saves never become completed", async ({
  page,
}) => {
  await mockArcadeService(page);
  await mockUnhomework(page);
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "I did this", exact: true }).first(),
  ).toBeDisabled();
  await page
    .getByRole("link", { name: "Sign in with your student username" })
    .click();
  await login(page, "fox");
  await page.evaluate(() => localStorage.setItem("mock-choiceSaveFail", "yes"));
  await page
    .getByRole("button", { name: "I did this", exact: true })
    .first()
    .click();
  await expect(page.getByRole("alert")).toContainText("Could not save");
  await expect(page.getByRole("button", { name: "Did it! Undo" })).toHaveCount(
    0,
  );
  await page.evaluate(() => localStorage.removeItem("mock-choiceSaveFail"));
  await page
    .getByRole("button", { name: "I did this", exact: true })
    .first()
    .click();
  await expect(page.getByRole("button", { name: "Did it! Undo" })).toHaveCount(
    1,
  );
  await page.getByRole("button", { name: "Did it! Undo" }).click();
  await expect(page.getByRole("button", { name: "Did it! Undo" })).toHaveCount(
    0,
  );
});
