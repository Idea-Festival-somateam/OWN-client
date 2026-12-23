const test = require("node:test");
const assert = require("node:assert/strict");
const ts = require("typescript");
const fs = require("node:fs");

const source = fs.readFileSync("src/utils/clubManage.ts", "utf8");
const out = {};
new Function(
  "exports",
  ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText,
)(out);
const { memberActions } = out;

test("클럽장은 운영진과 멤버를 모두 관리한다", () => {
  assert.deepEqual(memberActions("LEADER", "MEMBER"), [
    "assign",
    "transfer",
    "kick",
  ]);
  assert.deepEqual(memberActions("LEADER", "STAFF"), [
    "unassign",
    "transfer",
    "kick",
  ]);
});

test("운영진은 일반 멤버 강퇴만 할 수 있다", () => {
  assert.deepEqual(memberActions("STAFF", "MEMBER"), ["kick"]);
  assert.deepEqual(memberActions("STAFF", "STAFF"), []);
});

test("클럽장은 아무도 건드릴 수 없고, 멤버와 비회원은 아무것도 못 한다", () => {
  for (const role of ["LEADER", "STAFF", "MEMBER", "NONE", null])
    assert.deepEqual(memberActions(role, "LEADER"), []);
  for (const role of ["MEMBER", "NONE", null])
    for (const target of ["STAFF", "MEMBER"])
      assert.deepEqual(memberActions(role, target), []);
});
