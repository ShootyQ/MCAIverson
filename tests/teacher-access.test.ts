import { test } from "node:test";
import assert from "node:assert/strict";
import { isApprovedTeacher } from "../src/teacherPolicy.ts";
test("only the approved, verified Google identity receives teacher UI access", () => {
  const approved = {
    email: "andrewpcarlson85@gmail.com",
    emailVerified: true,
    providers: ["google.com"],
  };
  assert.equal(isApprovedTeacher(approved), true);
  assert.equal(
    isApprovedTeacher({ ...approved, email: "ANDREWPCARLSON85@gmail.com" }),
    true,
  );
  assert.equal(isApprovedTeacher(null), false);
  assert.equal(isApprovedTeacher({ ...approved, email: null }), false);
  assert.equal(
    isApprovedTeacher({ ...approved, email: "someone@example.com" }),
    false,
  );
  assert.equal(isApprovedTeacher({ ...approved, emailVerified: false }), false);
  assert.equal(
    isApprovedTeacher({ ...approved, providers: ["password"] }),
    false,
  );
});

test("Mrs. Iverson has verified Google access while the mistyped domain is denied", () => {
  const teacher = {
    email: "jiverson@minnetonkachristian.com",
    emailVerified: true,
    providers: ["google.com"],
  };
  assert.equal(isApprovedTeacher(teacher), true);
  assert.equal(
    isApprovedTeacher({ ...teacher, email: "jiverson@minetonkachristian.com" }),
    false,
  );
  assert.equal(isApprovedTeacher({ ...teacher, emailVerified: false }), false);
  assert.equal(
    isApprovedTeacher({ ...teacher, providers: ["password"] }),
    false,
  );
});
