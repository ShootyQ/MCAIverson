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
  const fox = page
    .locator(".class-student-card")
    .filter({ hasText: "littlefox" });
  const owl = page
    .locator(".class-student-card")
    .filter({ hasText: "wiseowl" });
  await expect(fox).toContainText("2 optional choices recorded");
  await expect(owl).toContainText("1 optional choices recorded");
  await page.goto("/teacher/students/fox/unhomework");
  await expect(
    page.locator(".student-choice-list li").filter({ hasText: "Done" }),
  ).toHaveCount(2);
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
