const test = require("node:test");
const assert = require("node:assert/strict");
const ts = require("typescript");
const fs = require("node:fs");

class ApiError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}
class Multipart {
  fields = [];
  append(key, value) {
    this.fields.push([key, value]);
  }
}
function load(path, deps) {
  const js = ts.transpileModule(
    fs.readFileSync("src/" + path + ".ts", "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  const exports = {};
  new Function("require", "exports", "FormData", js)(
    (name) => deps[name],
    exports,
    Multipart,
  );
  return exports;
}
const config = {
  maxDurationSeconds: 15,
  frame: { minCount: 2, maxCount: 4, maxLongSide: 640, maxBytes: 1000 },
};
function setup() {
  const requests = [],
    deleted = [],
    times = [];
  const api = {
    post: async (...args) => {
      requests.push(args);
      return { data: { analysisId: 42 } };
    },
    get: async (url) => {
      requests.push(url);
      return { data: {} };
    },
    delete: async (url) => requests.push(url),
  };
  const deps = { "@/api/client": { api, ApiError } };
  const video = load("api/videoGrades", deps);
  const utils = load("utils/videoFrames", deps);
  const player = {
    duration: 15,
    uri: "file:///private/clip.mp4",
    async generateThumbnailsAsync(time) {
      times.push(time);
      return [{ width: 1280, height: 720, release() {}, index: times.length }];
    },
  };
  const { uploadFrames } = load("components/video/frames", {
    ...deps,
    "@/api/videoGrades": video,
    "@/utils/videoFrames": utils,
    "expo-file-system": {
      File: class {
        constructor(uri) {
          this.uri = uri;
          this.exists = true;
          this.size = 800;
        }
        delete() {
          deleted.push(this.uri);
        }
      },
    },
    "expo-image-manipulator": {
      SaveFormat: { JPEG: "jpeg" },
      ImageManipulator: {
        manipulate(thumb) {
          let width = thumb.width;
          return {
            resize(size) {
              width = size.width;
            },
            release() {},
            async renderAsync() {
              return {
                release() {},
                async saveAsync({ format }) {
                  assert.equal(format, "jpeg");
                  return {
                    width,
                    height: 360,
                    uri: "file:///cache/" + thumb.index + ".jpg",
                  };
                },
              };
            },
          };
        },
      },
    },
  });
  return {
    requests,
    deleted,
    times,
    api,
    video,
    utils,
    player,
    uploadFrames,
    deps,
  };
}

test("15초 제한과 서버가 정한 장수 및 균등 간격을 적용한다", () => {
  const { utils } = setup();
  const times = utils.frameTimes(15, config);
  assert.equal(times.length, 4);
  assert.equal(times[0], 0);
  assert.ok(times[3] < 15 && times[3] > 14.9);
  assert.ok(Math.abs(times[2] - times[1] * 2) < 1e-8);
  for (const value of [0, NaN, 15.01, Infinity])
    assert.throws(() => utils.frameTimes(value, config));
  assert.throws(() =>
    utils.frameTimes(12, { ...config, maxDurationSeconds: 10 }),
  );
});

test("촬영 종료 오차는 0.5초까지 허용하되 제한 시간 안의 사진만 추출한다", async () => {
  const { utils, player, uploadFrames, times } = setup();
  player.duration = 15.03;
  await uploadFrames(
    player,
    config,
    "SOCCER",
    "SOCCER_DRIBBLE",
    true,
    new AbortController().signal,
    true,
  );
  assert.deepEqual(times, utils.frameTimes(15, config));
  assert.equal(utils.analysisDuration(15.5, config, true), 15);
  assert.throws(() => utils.frameTimes(15.501, config, true));
  assert.throws(() => utils.frameTimes(15.03, config, false));
  const shorter = { ...config, maxDurationSeconds: 10 };
  assert.equal(utils.analysisDuration(10.03, shorter, true), 10);
  assert.throws(() => utils.frameTimes(10.51, shorter, true));
});

test("원본 영상 없이 JPEG 사진만 순서대로 전송하고 임시 사진을 제거한다", async () => {
  const { requests, deleted, times, player, uploadFrames } = setup();
  const result = await uploadFrames(
    player,
    config,
    "SOCCER",
    "SOCCER_DRIBBLE",
    true,
    new AbortController().signal,
  );
  assert.equal(result.analysisId, 42);
  assert.equal(requests.length, 1);
  const [url, form] = requests[0];
  assert.equal(url, "/v1/ai/video-analyses");
  assert.deepEqual(form.fields.slice(0, 3), [
    ["sport", "SOCCER"],
    ["motion", "SOCCER_DRIBBLE"],
    ["consent", "true"],
  ]);
  assert.equal(form.fields.length, 7);
  assert.equal(times.length, 4);
  assert.ok(!JSON.stringify(requests).includes(player.uri));
  form.fields.slice(3).forEach(([key, file], index) => {
    assert.equal(key, "frames");
    assert.equal(file.type, "image/jpeg");
    assert.equal(file.uri, "file:///cache/" + (index + 1) + ".jpg");
    assert.equal(deleted[index], file.uri);
  });
});
test("전송 실패 시에도 임시 파일을 정리하고 기존 동의는 다시 보내지 않는다", async () => {
  const { api, deleted, player, uploadFrames } = setup();
  api.post = async (_, form) => {
    assert.ok(!form.fields.some(([k]) => k === "consent"));
    throw Error("offline");
  };
  await assert.rejects(
    uploadFrames(
      player,
      config,
      "SOCCER",
      "SOCCER_DRIBBLE",
      false,
      new AbortController().signal,
    ),
    /offline/,
  );
  assert.equal(deleted.length, 4);
});
test("영상, 원격 경로, 과대 사진, 부족한 장수는 요청 전에 거절한다", async () => {
  const { video, requests } = setup();
  const good = {
    uri: "file:///cache/a.jpg",
    size: 500,
    width: 640,
    height: 480,
  };
  for (const change of [
    { uri: "file:///clip.mov" },
    { uri: "file:///clip.mp4" },
    { uri: "https://example.com/x.jpg" },
    { size: 1001 },
    { width: 641 },
  ]) {
    await assert.rejects(
      video.analyze(
        "SOCCER",
        "SOCCER_DRIBBLE",
        false,
        [good, { ...good, ...change }],
        config.frame,
      ),
    );
  }
  await assert.rejects(
    video.analyze("SOCCER", "SOCCER_DRIBBLE", false, [good], config.frame),
  );
  assert.equal(requests.length, 0);
});
test("알림에서 해당 분석 결과를 열고 동작 단위로 삭제한다", async () => {
  const { video, deps, requests } = setup();
  const { notificationHref } = load("api/notifications", deps);
  assert.deepEqual(
    await notificationHref({ type: "VIDEO_ANALYSIS_FINISHED", analysisId: 42 }),
    { pathname: "/video-grade", params: { analysisId: "42" } },
  );
  await video.getAnalysis(42);
  await video.deleteGrade("SOCCER_DRIBBLE");
  assert.deepEqual(requests, [
    "/v1/ai/video-analyses/42",
    "/v1/me/video-grades/SOCCER_DRIBBLE",
  ]);
});
