const test = require("node:test");
const assert = require("node:assert/strict");
const ts = require("typescript");
const fs = require("node:fs");

function load(path) {
  const js = ts.transpileModule(fs.readFileSync(path, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const out = {};
  new Function("require", "exports", js)(() => ({}), out);
  return out;
}
const record = load("src/utils/gameRecord.ts");
const { timeAgo } = load("src/utils/chatTime.ts");
const { withSubject } = load("src/utils/josa.ts");

const base = {
  sport: "RUNNING",
  sportOther: null,
  ownLevel: null,
  ratedGameCount: 1,
  performanceAverage: null,
  levelComparison: null,
  mvpCount: 0,
  videoGrade: null,
};

test("출석률은 5번부터 보여준다", () => {
  const few = { recordCount: 3, attendedCount: null, lateCount: null, rate: null };
  const enough = { recordCount: 15, attendedCount: 12, lateCount: 2, rate: 80 };
  const none = { recordCount: 5, attendedCount: 0, lateCount: 0, rate: 0 };
  assert.equal(record.attendanceText(few), "기록 모으는 중 · 3/5회");
  assert.equal(record.attendanceShortText(few), "기록 모으는 중 · 3회");
  assert.equal(record.attendanceText(enough), "출석 12/15회 (80%) · 지각 2회");
  assert.equal(record.attendanceText(none), "출석 0/5회 (0%) · 지각 0회");
});

test("활약도와 수준 비교는 3경기부터 보여준다", () => {
  assert.equal(record.performanceText(base), "기록 모으는 중 · 1/3경기");
  assert.equal(record.comparisonText(base), "기록 모으는 중 · 1/3경기");
  const enough = {
    ...base,
    ratedGameCount: 15,
    performanceAverage: 4.2,
    levelComparison: { higher: 21, same: 14, lower: 3 },
  };
  assert.equal(record.performanceText(enough), "4.2 / 5점 · 15경기");
  assert.equal(record.comparisonText(enough), "높음 21 · 맞음 14 · 낮음 3");
  assert.equal(
    record.performanceText({ ...enough, performanceAverage: null }),
    "받은 점수 없음",
  );
});

test("관심 종목과 기록이 있는 종목을 한 번씩만 묶는다", () => {
  const merged = record.mergeSports(
    [{ sport: "RUNNING", level: "BEGINNER" }],
    [
      { ...base, ownLevel: "INTERMEDIATE" },
      { ...base, sport: "OTHER", sportOther: "클라이밍" },
      { ...base, sport: "OTHER", sportOther: "족구" },
    ],
  );
  assert.deepEqual(
    merged.map((m) => [m.key, m.level, m.record.ownLevel]),
    [
      ["RUNNING", "BEGINNER", "INTERMEDIATE"],
      ["OTHER:클라이밍", null, null],
      ["OTHER:족구", null, null],
    ],
  );
});

test("지난 시간과 이름 뒤 조사", () => {
  const now = Date.parse("2026-12-23T12:00:00Z");
  assert.equal(timeAgo("2026-12-23T11:59:40Z", now), "방금 전");
  assert.equal(timeAgo("2026-12-23T11:20:00Z", now), "40분 전");
  assert.equal(timeAgo("2026-12-23T10:00:00Z", now), "2시간 전");
  assert.equal(withSubject("치평 농구단"), "치평 농구단이");
  assert.equal(withSubject("상무 러닝크루"), "상무 러닝크루가");
  assert.equal(withSubject("OWN"), "OWN이(가)");
});
