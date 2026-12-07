import assert from "node:assert/strict";
import { test } from "node:test";

import { parsePastSeasons, parseSeason, seasonEnd, seasonStanding } from "./season";

// 2026-11-30 is a Monday.
const season = { start: "2026-11-30", name: null };

test("malformed storage reads as no season", () => {
  assert.equal(parseSeason(null), null);
  assert.equal(parseSeason("nope"), null);
  assert.equal(parseSeason('{"start":"soon"}'), null);
  assert.deepEqual(parsePastSeasons('{"start":"2026-01-05"}'), []);
});

test("a season starts on its Monday, whatever day was stored", () => {
  assert.equal(parseSeason('{"start":"2026-12-03","name":" Strong start "}')?.start, "2026-11-30");
  assert.equal(parseSeason('{"start":"2026-12-03","name":" Strong start "}')?.name, "Strong start");
});

test("twelve weeks end on a Sunday", () => {
  assert.equal(seasonEnd(season), "2027-02-21");
});

test("the first day is week one with eighty-four days ahead", () => {
  const standing = seasonStanding(season, "2026-11-30");
  assert.deepEqual(
    { week: standing.week, daysLeft: standing.daysLeft, over: standing.over },
    { week: 1, daysLeft: 84, over: false },
  );
});

test("weeks turn over on Mondays", () => {
  assert.equal(seasonStanding(season, "2026-12-06").week, 1);
  assert.equal(seasonStanding(season, "2026-12-07").week, 2);
});

test("the seventh week is the halfway look", () => {
  assert.equal(seasonStanding(season, "2027-01-11").midway, true);
  assert.equal(seasonStanding(season, "2027-01-04").midway, false);
});

test("the last day is still the season; the day after, it is over", () => {
  const last = seasonStanding(season, "2027-02-21");
  assert.deepEqual(
    { week: last.week, daysLeft: last.daysLeft, over: last.over },
    { week: 12, daysLeft: 1, over: false },
  );
  const after = seasonStanding(season, "2027-02-22");
  assert.deepEqual(
    { week: after.week, daysLeft: after.daysLeft, over: after.over },
    { week: 12, daysLeft: 0, over: true },
  );
});
