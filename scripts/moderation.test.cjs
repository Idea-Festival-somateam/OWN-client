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
const moderation = load("src/utils/moderation.ts");
const { latestSent } = load("src/utils/alliance.ts");
const { withCompanion } = load("src/utils/josa.ts");

const NOW = Date.parse("2026-12-23T10:00:00Z");
const after = (minutes) => new Date(NOW + minutes * 60 * 1000).toISOString();

test("남은 시간", () => {
  const left = (minutes) => moderation.remainingText(after(minutes), NOW);
  assert.equal(left(23 * 60 + 42), "23시간 42분 남음");
  assert.equal(left(24 * 60), "24시간 남음");
  assert.equal(left(24 * 60 + 0.5), "24시간 남음");
  assert.equal(left(6 * 24 * 60 + 180), "6일 3시간 남음");
  assert.equal(left(7 * 24 * 60), "7일 남음");
  assert.equal(left(0.2), "1분 남음");
});

test("타임아웃 길이", () => {
  const length = (hours) =>
    moderation.timeoutLength(after(0), after(hours * 60));
  assert.equal(length(24), "24시간");
  assert.equal(length(7 * 24), "7일");
  assert.equal(length(30 * 24), "30일");
});

test("경고 안내는 다음에 받을 타임아웃을 알려준다", () => {
  const notice = (strikeCount) => moderation.strikeNotice({ strikeCount });
  assert.equal(notice(0), null);
  assert.match(notice(1).title, /1번째/);
  assert.match(notice(1).body, /24시간/);
  assert.match(notice(2).body, /7일/);
  assert.match(notice(3).body, /30일 동안 댓글/);
});

test("걸린 항목은 겹치지 않게, 모르는 항목은 부적절한 말로", () => {
  assert.equal(
    moderation.categoryText([
      { categories: ["INSULT", "HATE"] },
      { categories: ["INSULT", "NEW"] },
    ]),
    "욕설·모욕, 비하, 부적절한 말",
  );
  assert.equal(moderation.categoryText([]), "");
});

test("걸린 댓글은 항목을 알려주고, 항목을 모르면 일반 문구를 쓴다", () => {
  const text = (details) => moderation.flaggedCommentText({ details });
  assert.equal(
    text([
      { field: "comment", reason: "INSULT" },
      { field: "comment", reason: "HATE" },
      { field: "message", reason: "SEXUAL" },
    ]),
    "욕설·모욕, 비하에 해당하는 말이 있어요.",
  );
  assert.equal(text([]), "쓸 수 없는 표현이 있어요.");
  assert.equal(text(undefined), "쓸 수 없는 표현이 있어요.");
});

test("보낸 연합 요청은 클럽마다 최근 것만, 수락된 것은 뺀다", () => {
  const row = (requestId, clubId, status) => ({
    requestId,
    club: { clubId },
    status,
  });
  const shown = latestSent([
    row(5, 1, "PENDING"),
    row(4, 1, "REJECTED"),
    row(3, 2, "ACCEPTED"),
    row(2, 2, "EXPIRED"),
    row(1, 3, "EXPIRED"),
  ]);
  assert.deepEqual(
    shown.map((r) => r.requestId),
    [5, 1],
  );
});

test("과/와", () => {
  assert.equal(withCompanion("운암 민턴클럽"), "운암 민턴클럽과");
  assert.equal(withCompanion("상무 러닝크루"), "상무 러닝크루와");
  assert.equal(withCompanion("OWN"), "OWN과(와)");
});
