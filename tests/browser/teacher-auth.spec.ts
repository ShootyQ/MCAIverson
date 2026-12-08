import { mockArcadeService } from "./mockArcadeService";
import { test, expect } from "@playwright/test";
import { mockTeacherAuth } from "./mockTeacherAuth";

test("signed-out visitors see a Google sign-in button, not teacher data", async ({
  page,
}) => {
  await page.goto("/teacher");
  await expect(
    page.getByRole("button", { name: "Sign in with Google" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /Robin/ })).toHaveCount(0);
});
test("approved Google account opens dashboard, survives reload, and signs out", async ({
  page,
}) => {
  await mockTeacherAuth(page, "andrewpcarlson85@gmail.com");
  await mockArcadeService(page);
  await page.goto("/teacher");
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await expect(
    page.getByRole("heading", { name: "Every explorer, growing." }),
  ).toBeVisible();
  await expect(
    page.getByText("andrewpcarlson85@gmail.com", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Every explorer, growing." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Sign in with Google" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /Robin/ })).toHaveCount(0);
});
test("another Google account cannot open the teacher dashboard", async ({
  page,
}) => {
  await mockTeacherAuth(page, "other@example.com");
  await page.goto("/teacher");
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "This account does not have teacher access" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /Robin/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Sign in with Google" }),
  ).toBeVisible();
});
test("cancelled popup shows a retryable message", async ({ page }) => {
  await mockTeacherAuth(page, "andrewpcarlson85@gmail.com", true);
  await page.goto("/teacher");
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await expect(page.getByRole("alert")).toContainText("Sign-in was cancelled.");
  await expect(
    page.getByRole("button", { name: "Sign in with Google" }),
  ).toBeEnabled();
});

test("Mrs. Iverson can sign in to the teacher area", async ({ page }) => {
  await mockTeacherAuth(page, "jiverson@minnetonkachristian.com");
  await mockArcadeService(page);
  await page.goto("/teacher");
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await expect(
    page.getByRole("heading", { name: "Student results", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("jiverson@minnetonkachristian.com", { exact: true }),
  ).toBeVisible();
});
