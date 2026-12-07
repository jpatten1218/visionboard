import assert from "node:assert/strict";
import { test } from "node:test";

import { longestRun, streakOf, summariseMoments, type Moment } from "./moments";

const TODAY = "2026-12-07";

function back(n: number): string {
  const date = new Date(`${TODAY}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - n);
  return date.toISOString().slice(0, 10);
}

let seq = 0;
const at = (n: number, area?: [string, number]): Moment => ({
  id: `m${seq++}`,
  note: `something good ${n}`,
  on: back(n),
  categoryName: area?.[0] ?? null,
  categorySlot: area?.[1] ?? null,
});

const AREAS = [
  { name: "Fatherhood/Family", color_slot: 1 },
  { name: "Physical", color_slot: 2 },
  { name: "Adventure", color_slot: 5 },
];

test("a run ending today counts today", () => {
  const stats = summariseMoments([0, 1, 2, 3, 4].map((n) => at(n)), TODAY);
  assert.equal(stats.streak, 5);
  assert.equal(stats.loggedToday, true);
  assert.equal(stats.best, 5);
  assert.equal(stats.total, 5);
});

test("an empty morning does not break the streak", () => {
  // Five days up to and including yesterday; nothing written today yet.
  const stats = summariseMoments([1, 2, 3, 4, 5].map((n) => at(n)), TODAY);
  assert.equal(stats.streak, 5);
  assert.equal(stats.loggedToday, false);
});

test("a lapsed run reads zero but keeps the best and the total", () => {
  const stats = summariseMoments([3, 4, 5, 6].map((n) => at(n)), TODAY);
  assert.equal(stats.streak, 0);
  assert.equal(stats.best, 4);
  assert.equal(stats.total, 4);
});

test("several moments on one day are one day of streak", () => {
  const stats = summariseMoments([at(0), at(0), at(0), at(1)], TODAY);
  assert.equal(stats.streak, 2);
  assert.equal(stats.total, 4);
  assert.equal(stats.activeLast30, 2);
});

test("marks are read off the best run, never the current one", () => {
  const long = Array.from({ length: 40 }, (_, index) => at(100 + index));
  const now = [at(0), at(1)];
  const stats = summariseMoments([...long, ...now], TODAY);

  assert.equal(stats.streak, 2);
  assert.equal(stats.best, 40);
  assert.deepEqual(stats.ladder.reached, [3, 7, 14, 30]);
  assert.equal(stats.ladder.next, 3);
  assert.equal(stats.ladder.toGo, 1);
});

test("sources list every area, including the ones on nothing", () => {
  const stats = summariseMoments(
    [
      ...Array.from({ length: 5 }, (_, i) => at(i, ["Physical", 2])),
      ...Array.from({ length: 9 }, (_, i) => at(i, ["Fatherhood/Family", 1])),
      at(3),
      // Outside the 90-day window, so it must not be counted.
      at(200, ["Physical", 2]),
    ],
    TODAY,
    AREAS,
  );

  assert.deepEqual(stats.sources, [
    { name: "Fatherhood/Family", slot: 1, count: 9 },
    { name: "Physical", slot: 2, count: 5 },
    { name: "Unsorted", slot: null, count: 1 },
    { name: "Adventure", slot: 5, count: 0 },
  ]);
});

test("the unsorted row only appears when something is in it", () => {
  const stats = summariseMoments([at(0, ["Physical", 2])], TODAY, AREAS);
  assert.equal(
    stats.sources.some((source) => source.name === "Unsorted"),
    false,
  );
});

test("the ribbon is twelve weeks ending today", () => {
  const stats = summariseMoments([at(0), at(0)], TODAY);
  assert.equal(stats.ribbon.length, 84);
  assert.deepEqual(stats.ribbon[stats.ribbon.length - 1], { day: TODAY, count: 2 });
  assert.equal(stats.ribbon[0].day, back(83));
});

test("nothing logged is safe and says so with zeroes", () => {
  const stats = summariseMoments([], TODAY, AREAS);
  assert.equal(stats.streak, 0);
  assert.equal(stats.best, 0);
  assert.equal(stats.total, 0);
  assert.equal(stats.resurfaced, null);
  assert.deepEqual(
    stats.sources.map((source) => source.count),
    [0, 0, 0],
  );
});

test("what resurfaces is older than a fortnight and holds still", () => {
  const moments = [at(1), at(40), at(90)];
  const first = summariseMoments(moments, TODAY);
  const second = summariseMoments(moments, TODAY);

  assert.ok(first.resurfaced);
  assert.equal(first.resurfaced.id, second.resurfaced?.id);
  assert.ok(first.resurfaced.on <= back(15));
});

test("longestRun finds the longest chain, not the latest", () => {
  assert.equal(longestRun([]), 0);
  assert.equal(longestRun(["2026-12-01"]), 1);
  assert.equal(
    longestRun(["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-06", "2026-12-07"]),
    3,
  );
});

test("streakOf stops at the first gap", () => {
  const days = new Set(["2026-12-07", "2026-12-06", "2026-12-04"]);
  assert.equal(streakOf(days, "2026-12-07"), 2);
});
