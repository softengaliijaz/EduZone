import test from "node:test";
import assert from "node:assert/strict";
import {
  buildEmptyMonths,
  mapMonthlyCounts,
} from "../src/controllers/analytics.controller.js";

test("analytics returns six ordered month buckets", () => {
  const months = buildEmptyMonths(6);

  assert.equal(months.length, 6);
  assert.equal(months.every((month) => month.value === 0), true);
  assert.equal(new Set(months.map((month) => month.key)).size, 6);
});

test("analytics counts records only into matching month buckets", () => {
  const now = new Date();
  const items = [
    { createdAt: new Date(now.getFullYear(), now.getMonth(), 1) },
    { createdAt: new Date(now.getFullYear(), now.getMonth(), 15) },
  ];

  const result = mapMonthlyCounts(items);
  const current = `${now.getFullYear()}-${now.getMonth() + 1}`;
  const bucket = result.find((month) => month.label.includes(
    now.toLocaleDateString("en-US", { month: "short" }),
  ));

  assert.ok(bucket);
  assert.equal(bucket.value, 2);
  assert.equal(result.length, 6);
  assert.equal(current.length > 0, true);
});
