const test = require("node:test");
const assert = require("node:assert/strict");
const ts = require("typescript");
const fs = require("node:fs");

function load(name) {
  const calls = [];
  const request =
    (method) =>
    async (...args) => {
      calls.push([method, ...args]);
      return { data: args[1] };
    };
  const api = {
    get: request("GET"),
    put: request("PUT"),
    delete: request("DELETE"),
  };
  const source = fs.readFileSync("src/api/" + name + ".ts", "utf8");
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const out = {};
  new Function("require", "exports", js)(() => ({ api }), out);
  return { ...out, calls };
}

test("평가 열림과 MVP 알림은 같은 경기의 평가와 결과로 각각 이동한다", async () => {
  const { notificationHref } = load("notifications");
  for (const [type, view] of [
    ["REVIEW_OPENED", "list"],
    ["MVP_SELECTED", "results"],
  ]) {
    assert.deepEqual(await notificationHref({ type, postId: 42, clubId: 3 }), {
      pathname: "/meetings/reviews",
      params: { postId: "42", view },
    });
    assert.equal(
      await notificationHref({ type, postId: null, clubId: 3 }),
      null,
    );
  }
});

test("출석·지각만 투표 대상이며 불참이면 댓글만, 등급이 없으면 수준 비교 없이 저장한다", async () => {
  const { saveReview, attended, calls } = load("reviews");
  const draft = {
    performance: 5,
    levelComparison: "HIGHER",
    comment: " 좋아요 ",
  };
  for (const attendance of ["PRESENT", "LATE", "NO_SHOW", "EXCUSED"]) {
    const target = { attendance, userId: 7, ownLevel: "ENTRY" };
    const present = ["PRESENT", "LATE"].includes(attendance);
    assert.equal(attended(target), present);
    await saveReview(42, target, draft);
    assert.deepEqual(calls.pop(), [
      "PUT",
      "/v1/posts/42/reviews/7",
      {
        performance: present ? 5 : null,
        levelComparison: present ? "HIGHER" : null,
        comment: "좋아요",
      },
    ]);
  }
  assert.deepEqual(
    await saveReview(
      42,
      { attendance: "LATE", userId: 7, ownLevel: null },
      { ...draft, comment: " " },
    ),
    { performance: 5, levelComparison: null, comment: null },
  );
});

test("평가 조회, 한 명 투표와 취소, 댓글만 삭제, 결과 조회 요청을 구분한다", async () => {
  const api = load("reviews");
  await api.getReviews(42);
  await api.vote(42, 7);
  await api.vote(42, null);
  await api.deleteComment(42, 7);
  await api.getResults(42);
  assert.deepEqual(api.calls, [
    ["GET", "/v1/posts/42/reviews"],
    ["PUT", "/v1/posts/42/mvp-vote", { userId: 7 }],
    ["PUT", "/v1/posts/42/mvp-vote", { userId: null }],
    ["DELETE", "/v1/posts/42/reviews/7/comment"],
    ["GET", "/v1/posts/42/results"],
  ]);
});
