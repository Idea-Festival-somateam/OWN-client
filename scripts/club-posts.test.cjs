const test = require("node:test");
const assert = require("node:assert/strict");
const ts = require("typescript");
const fs = require("node:fs");

function load(file, deps = {}) {
  const source = fs.readFileSync("src/" + file + ".ts", "utf8");
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const out = {};
  new Function("require", "exports", js)((key) => deps[key], out);
  return out;
}

const { postOptions, canManagePost } = load("utils/postOptions");
const sport = "BADMINTON";

test("개인 모집글은 기본 요청을 유지하고 출석률만 따로 설정할 수 있다", () => {
  assert.deepEqual(postOptions({ sport }, null), {
    conditions: {
      levelMin: null,
      levelMax: null,
      gender: null,
      ageMin: null,
      ageMax: null,
    },
  });
  for (const rate of [50, 70, 90]) {
    const body = postOptions({ sport, attendance: String(rate) }, null);
    assert.equal(body.conditions.attendanceRateMin, rate);
    assert.equal(body.clubId, undefined);
  }
});

test("클럽과 참가 범위를 함께 보내고 기타 종목에는 OWN 등급을 보내지 않는다", () => {
  for (const joinScope of ["ANYONE", "MEMBERS_ONLY"]) {
    const params = {
      clubId: "2",
      sport,
      joinScope,
      levelBasis: "OWN_LEVEL",
      attendance: "70",
    };
    const body = postOptions(params, "BEGINNER");
    assert.equal(body.clubId, 2);
    assert.equal(body.joinScope, joinScope);
    assert.equal(body.conditions.levelBasis, "OWN_LEVEL");
    assert.equal(body.conditions.levelMin, "BEGINNER");
    assert.equal(body.conditions.attendanceRateMin, 70);
    assert.equal(
      postOptions({ ...params, sport: "OTHER" }, "BEGINNER").conditions
        .levelBasis,
      undefined,
    );
  }
});

test("클럽장과 현재 운영진인 작성자만 클럽 글을 관리한다", () => {
  const post = { club: { clubId: 2 }, joinScope: "ANYONE" };
  assert.ok(canManagePost(post, false, "LEADER"));
  assert.ok(canManagePost(post, true, "STAFF"));
  assert.ok(!canManagePost(post, false, "STAFF"));
  assert.ok(!canManagePost(post, true, "MEMBER"));
  assert.ok(!canManagePost({ ...post, club: null }, true, "LEADER"));
  assert.ok(canManagePost({}, true));
  assert.ok(!canManagePost({}, false, "LEADER"));
});

test("가입한 클럽의 모든 페이지에서 클럽장·운영진만 표시한다", async () => {
  const roles = ["MEMBER", "LEADER", "NONE", "STAFF"];
  const { usePostingClubs } = load("api/postClubs", {
    "@/stores/session": { useSession: () => 1 },
    "@tanstack/react-query": { useQuery: ({ queryFn }) => queryFn() },
    "@/api/client": {
      api: {
        get: async (path, { params }) => {
          assert.equal(path, "/v1/me/clubs");
          assert.equal(params.status, "JOINED");
          const page = params.page;
          return {
            data: {
              content: [{ club: { clubId: page }, myRole: roles[page] }],
              hasNext: page < 3,
            },
          };
        },
      },
    },
  });
  assert.deepEqual(await usePostingClubs(true), [{ clubId: 1 }, { clubId: 3 }]);
});
