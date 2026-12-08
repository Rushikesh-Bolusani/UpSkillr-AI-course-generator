import assert from "node:assert/strict";
import { test } from "node:test";
import { streakOf } from "../src/services/streak.js";

test("streak counts days in a row up to today or yesterday", () => {
  assert.deepEqual(streakOf([], "2026-03-10"), { current: 0, longest: 0 });
  assert.deepEqual(streakOf(["2026-03-08", "2026-03-09", "2026-03-10"], "2026-03-10"), { current: 3, longest: 3 });
  // nothing yet today: yesterday's streak still counts
  assert.deepEqual(streakOf(["2026-03-08", "2026-03-09"], "2026-03-10"), { current: 2, longest: 2 });
  // a missed day ends it
  assert.deepEqual(streakOf(["2026-03-01", "2026-03-02", "2026-03-03", "2026-03-07"], "2026-03-09"), { current: 0, longest: 3 });
  // across a month end, with duplicates
  assert.deepEqual(streakOf(["2026-02-28", "2026-03-01", "2026-03-01"], "2026-03-01"), { current: 2, longest: 2 });
});
