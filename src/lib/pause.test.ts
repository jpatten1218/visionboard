import assert from "node:assert/strict";
import { test } from "node:test";

import { activePause, parsePauses, restDaysOf } from "./pause";

test("malformed storage reads as no pauses", () => {
  assert.deepEqual(parsePauses(null), []);
  assert.deepEqual(parsePauses("not json"), []);
  assert.deepEqual(parsePauses('{"from":"2026-12-01"}'), []);
  assert.deepEqual(parsePauses('[{"from":"2026-12-05","to":"2026-12-01"}]'), []);
});

test("a pause covers every day from start to end", () => {
  const pauses = parsePauses('[{"from":"2026-12-01","to":"2026-12-03","why":"Travel"}]');
  assert.deepEqual([...restDaysOf(pauses)], ["2026-12-01", "2026-12-02", "2026-12-03"]);
  assert.equal(activePause(pauses, "2026-12-02")?.why, "Travel");
  assert.equal(activePause(pauses, "2026-12-04"), null);
});

test("a pause is capped, however it was stored", () => {
  const pauses = parsePauses('[{"from":"2026-01-01","to":"2026-12-31"}]');
  assert.equal(restDaysOf(pauses).size, 30);
});
