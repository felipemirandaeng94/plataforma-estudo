const assert = require("node:assert/strict");
const { buildSync } = require("esbuild");
const js = buildSync({
  entryPoints: ["src/rewards.ts"],
  bundle: true,
  write: false,
  platform: "node",
  format: "cjs",
}).outputFiles[0].text;
const m = { exports: {} };
new Function("module", js)(m);
const { rewards } = m.exports;
const start = "2026-12-14";
const empty = { sessions: [], reviews: [] };
const row = (i, day = start) => ({
  id: String(i),
  when: day,
  day,
  i,
  done: true,
  sec: 1800,
  q: 10,
  h: 7,
  ex: 0,
  note: "",
});
const calc = (sessions, day = start, extra = {}) =>
  rewards({ ...empty, sessions, ...extra }, day);
assert.equal(calc([]).xp, 0);
assert.equal(calc([]).score, null);
assert.equal(calc([row(0)]).xp, 47);
assert.equal(calc([row(0), row(0)]).xp, 47);
assert.equal(calc([{ ...row(0), sec: 86400, q: 0, h: 0 }]).xp, 180);
assert.equal(calc([{ ...row(1), corrected: 2 }, row(0)]).xp, 100);
assert.equal(calc([row(0)], "2026-12-16", { rest: ["2026-12-15"] }).streak, 1);
assert.equal(calc([row(0)], "2026-12-16").streak, 0);
assert.equal(
  calc([], start, {
    reviews: [{ id: "1", i: 0, date: start, ok: true, finished: start }],
  }).xp,
  55,
);
const week = calc(
  Array.from({ length: 11 }, (_, i) => row(i, "2026-12-" + (14 + (i % 4)))),
  "2026-12-17",
);
assert.equal(week.goals[0].timely, true);
assert.equal(week.wins["Semana Perfeita"], "2026-12-17");
assert.equal(week.streak, 4);
assert.equal(week.score, 661);
assert.equal(week.level, 1);
assert.equal(
  calc([{ ...row(0), q: 500, h: 450, run: 33 }]).badges[1].dates[0],
  start,
);
console.log("XP, metas, score, descanso e medalhas OK");
