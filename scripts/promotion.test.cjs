const test = require("node:test");
const assert = require("node:assert/strict");
const ts = require("typescript");
const fs = require("node:fs");

function load(path, api) {
  const source = fs.readFileSync("src/" + path + ".ts", "utf8");
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const out = {};
  new Function("require", "exports", js)(() => ({ api }), out);
  return out;
}
const { canPromote, canExtend, validDeadline, movedSchedule } =
  load("utils/promotion");
const post = {
  postId: 42,
  status: "OPEN",
  capacity: 8,
  confirmedCount: 3,
  myParticipation: "AUTHOR",
  startAt: "2027-01-03T14:00:00+09:00",
  deadlineCustom: true,
  deadlineAt: "2027-01-02T14:00:00+09:00",
  place: "체육관",
  region: "12300",
};
const start = Date.parse(post.startAt);
const deadline = Date.parse(post.deadlineAt);
const now = deadline - 3600000;

test("개인 글은 작성자, 클럽 글은 작성 여부와 무관하게 클럽장과 운영진만 홍보한다", () => {
  assert.ok(canPromote(post));
  assert.ok(!canPromote({ ...post, myParticipation: "NONE" }));
  const club = { ...post, club: { clubId: 1 }, myParticipation: "NONE" };
  for (const role of ["LEADER", "STAFF"]) assert.ok(canPromote(club, role));
  assert.ok(!canPromote({ ...club, myParticipation: "AUTHOR" }, "MEMBER"));
});

test("모집 마감은 기존 마감과 현재 시각 이후부터 시작 시각까지 연장한다", () => {
  assert.ok(!validDeadline(post, deadline, now));
  assert.ok(!validDeadline(post, deadline + 1, deadline + 2));
  assert.ok(validDeadline(post, start, now));
  assert.ok(!validDeadline(post, start + 1, now));
  assert.ok(!validDeadline({ ...post, deadlineCustom: false }, start, now));
  const closed = { ...post, status: "CLOSED", closedReason: "DEADLINE" };
  assert.ok(canExtend(closed, deadline + 1));
  assert.ok(!canExtend(closed, start));
  assert.ok(!canExtend({ ...closed, closedReason: "CAPACITY" }, now));
  assert.ok(!canExtend({ ...post, status: "CANCELLED" }, now));
});
test("일정을 옮기면 장소와 마감 간격을 유지하고 재모집 선택을 전달한다", () => {
  const next = start + 86400000;
  const result = movedSchedule(post, next, next + 3600000);
  assert.equal(result.deadlineAt, new Date(start).toISOString());
  assert.equal(result.place, post.place);
  assert.equal(result.region, post.region);
  assert.equal(result.reopen, null);
  for (const reopen of [false, true]) {
    const automatic = movedSchedule(
      { ...post, deadlineCustom: false },
      next,
      next + 3600000,
      reopen,
    );
    assert.equal(automatic.deadlineAt, null);
    assert.equal(automatic.reopen, reopen);
  }
});
test("인원 부족은 선택 화면으로, 추천과 자동 홍보 알림은 모집글로 이동한다", async () => {
  const { notificationHref } = load("api/notifications");
  assert.deepEqual(
    await notificationHref({ postId: 42, type: "POST_SHORTAGE" }),
    {
      pathname: "/meetings/manage/promotion",
      params: { postId: "42", step: "shortage" },
    },
  );
  for (const type of ["PROMOTED_POST", "CLUB_PROMOTED", "PROMOTION_SENT"]) {
    assert.equal(
      await notificationHref({ type, postId: 42, clubId: 1 }),
      "/meetings/42",
    );
    assert.equal(await notificationHref({ type, postId: null }), null);
  }
});
test("연장과 홍보 상태 조회, 초안, 발송, 자동 홍보의 요청을 구분한다", async () => {
  const calls = [];
  const request =
    (method) =>
    async (...args) => {
      calls.push([method, ...args]);
      return { data: {} };
    };
  const api = load("api/promotion", {
    get: request("GET"),
    post: request("POST"),
    put: request("PUT"),
  });
  await api.extendDeadline(42, post.startAt);
  await api.getPromotion(42);
  await api.getDraft(42);
  await api.sendPromotion(42, ["FOLLOWERS", "MATCHING_USERS"], " 초대합니다 ");
  await api.setAuto(42, false);
  assert.deepEqual(calls, [
    ["POST", "/v1/posts/42/extend", { deadlineAt: post.startAt }],
    ["GET", "/v1/posts/42/promotion"],
    ["POST", "/v1/posts/42/promotion/draft"],
    [
      "POST",
      "/v1/posts/42/promotion",
      { audiences: ["FOLLOWERS", "MATCHING_USERS"], message: "초대합니다" },
    ],
    ["PUT", "/v1/posts/42/promotion/auto", { enabled: false }],
  ]);
});
