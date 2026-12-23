// node --test scripts/dialog.test.cjs
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

const src = path.join(__dirname, "../src");
const code = ts.transpileModule(
  fs.readFileSync(path.join(src, "utils/dialog.ts"), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS } },
).outputText;

function load(os, { native = () => {}, window = {} } = {}) {
  const module = { exports: {} };
  vm.runInNewContext(code, {
    module,
    exports: module.exports,
    window,
    Promise,
    require: () => ({ Platform: { OS: os }, Alert: { alert: native } }),
  });
  return module.exports;
}

test("웹에서는 브라우저 창을 띄우고, 닫은 뒤에 onClose를 부른다", () => {
  const calls = [];
  const { showAlert } = load("web", {
    window: { alert: (text) => calls.push(text) },
    native: () => assert.fail("웹에서 Alert를 부르면 아무것도 안 뜬다"),
  });
  showAlert("제목", "내용");
  showAlert("제목", "내용", () => calls.push("닫힘"));
  assert.deepEqual(calls, ["제목\n내용", "제목\n내용", "닫힘"]);
});

test("웹의 둘 중 고르기는 확인과 취소가 무엇인지 알려 주고 고른 값을 준다", async () => {
  for (const answer of [true, false]) {
    let text;
    const { askChoice } = load("web", {
      window: { confirm: (value) => ((text = value), answer) },
    });
    assert.equal(
      await askChoice("열까요?", "설명", "다시 모집", "마감 유지"),
      answer,
    );
    assert.match(text, /확인: 다시 모집 \/ 취소: 마감 유지/);
  }
});

test("앱에서는 고르기 전에 닫히지 않고 단추 이름대로 값을 준다", async () => {
  for (const [label, expected] of [
    ["다시 모집", true],
    ["마감 유지", false],
  ]) {
    const { askChoice } = load("ios", {
      native: (_title, _message, buttons, options) => {
        assert.equal(options.cancelable, false);
        buttons.find((button) => button.text === label).onPress();
      },
    });
    assert.equal(
      await askChoice("열까요?", "설명", "다시 모집", "마감 유지"),
      expected,
    );
  }
});

test("앱에서는 확인을 눌러야 onClose를 부른다", () => {
  let press;
  let closed = 0;
  const { showAlert } = load("android", {
    native: (_title, _message, buttons) => (press = buttons?.[0].onPress),
  });
  showAlert("제목", "내용", () => closed++);
  assert.equal(closed, 0);
  press();
  assert.equal(closed, 1);
});

test("화면은 웹에서 안 뜨는 Alert를 바로 쓰지 않는다", () => {
  const direct = fs
    .readdirSync(src, { recursive: true })
    .filter((file) => /\.tsx?$/.test(file) && !file.endsWith("dialog.ts"))
    .filter((file) =>
      /\bAlert\.alert\(/.test(fs.readFileSync(path.join(src, file), "utf8")),
    );
  assert.deepEqual(direct, []);
});
