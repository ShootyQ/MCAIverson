import { test } from "node:test";
import assert from "node:assert/strict";
import { assignmentStatus, type Assignment } from "../src/learningModules";
test("optional targets distinguish participation from completion", () => {
  const a = { target: null } as Assignment;
  assert.equal(
    assignmentStatus(a, { count: 0, updatedAt: null }),
    "Not started",
  );
  assert.equal(assignmentStatus(a, { count: 3, updatedAt: null }), "Practiced");
  a.target = 5;
  assert.equal(
    assignmentStatus(a, { count: 3, updatedAt: null }),
    "In progress",
  );
  assert.equal(assignmentStatus(a, { count: 5, updatedAt: null }), "Completed");
  assert.equal(assignmentStatus(a, { count: 8, updatedAt: null }), "Completed");
});
