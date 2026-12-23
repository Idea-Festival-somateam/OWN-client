const test = require("node:test");
const assert = require("node:assert/strict");
const ts = require("typescript");
const fs = require("node:fs");
const axios = require("axios");
// Inject an offline adapter and in-memory session instead of loading Expo native modules.
function setup(os = "ios") {
  let token = "old";
  const calls = [];
  const state = {
    generation: 1,
    isLoggedIn: true,
    accessToken: "expired",
    signIn: async (t) => {
      token = t.refreshToken;
      state.accessToken = t.accessToken;
    },
  };
  const adapter = async (config) => {
    const { url, headers } = config;
    calls.push(config);
    let data = [];
    if (
      url === "/v1/chat/unread-count" &&
      headers.Authorization === "Bearer fresh"
    )
      data = { total: 3 };
    else if (url.endsWith("/reissue"))
      data = { accessToken: "fresh", refreshToken: "new" };
    else if (headers.Authorization === "Bearer expired")
      throw new axios.AxiosError("expired", "401", config, null, {
        status: 401,
        data: { code: "TOKEN_EXPIRED" },
      });
    else if (url.endsWith("/participations"))
      data = {
        status: "CONFIRMED",
        post: { postId: 52 },
        chatRoomId: null,
        participationId: 12,
      };
    else if (url.endsWith("/images")) data = { imageUrl: "/example.png" };
    return { config, status: 200, headers: {}, data };
  };
  const deps = {
    axios: { ...axios, create: (o) => axios.create({ ...o, adapter }) },
    "@/api/tokenStorage": { tokenStorage: { get: async () => token } },
    "@/stores/session": { useSession: { getState: () => state } },
    "react-native": { Platform: { OS: os } },
  };
  for (const name of [
    "utils/photoForm",
    "api/client",
    "api/meetings",
    "api/auth",
    "api/chat",
    "api/profile",
    "api/clubs",
  ]) {
    const source = fs.readFileSync("src/" + name + ".ts", "utf8");
    const js = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText;
    const out = (deps["@/" + name] = {});
    new Function("require", "exports", "process", js)(
      (key) => deps[key] ?? {},
      out,
      {
        env: {
          EXPO_PUBLIC_API_URL: "https://example.invalid",
          EXPO_PUBLIC_CHAT_URL: "https://chat.invalid",
        },
      },
    );
  }
  return {
    ...deps["@/api/meetings"],
    ...deps["@/api/auth"],
    ...deps["@/api/chat"],
    uploadProfileImage: deps["@/api/profile"].uploadProfileImage,
    uploadClubImage: deps["@/api/clubs"].uploadClubImage,
    reissueToken: deps["@/api/client"].reissueToken,
    calls,
    state,
  };
}
test("chat and meetings share refresh and retry on their own servers", async () => {
  const s = setup();
  const [total] = await Promise.all([s.getUnreadCount(), s.getMyPosts()]);
  assert.equal(total, 3);
  assert.equal(s.calls.filter((c) => c.url.endsWith("/reissue")).length, 1);
  for (const c of s.calls) {
    if (c.url.endsWith("/reissue")) continue;
    assert.equal(
      c.baseURL,
      c.url.startsWith("/v1/chat/")
        ? "https://chat.invalid"
        : "https://example.invalid",
    );
    assert.equal(c.params?.userId, undefined);
    assert.equal(c.params?.viewerId, undefined);
  }
});
test("socket reissue requests share a single rotation", async () => {
  const s = setup();
  await Promise.all([s.reissueToken(), s.reissueToken()]);
  assert.equal(s.calls.length, 1);
  assert.equal(s.calls[0].url, "https://example.invalid/v1/auth/reissue");
});
test("meeting creation, detail and management request contracts", async () => {
  const s = setup();
  s.state.accessToken = "fresh";
  const body = { title: "offline", imageUrls: ["/example.png"] };
  await s.createMeeting(body);
  await s.getMeetingDetail(52);
  await s.updateMeeting(52, { title: "updated" });
  await s.updateMeetingSchedule(52, { place: "test" });
  await s.cancelParticipation(52);
  await s.cancelMeeting(52);
  assert.deepEqual(JSON.parse(s.calls[0].data), body);
  assert.deepEqual(
    s.calls.map((c) => c.method + " " + c.url),
    [
      "post /v1/posts",
      "get /v1/posts/52",
      "patch /v1/posts/52",
      "patch /v1/posts/52/schedule",
      "delete /v1/posts/52/participations/me",
      "post /v1/posts/52/cancel",
    ],
  );
});
test("public lists and signup omit stale tokens", async () => {
  const s = setup();
  await s.getSports();
  await s.getRegions();
  await s.signup({ nickname: "example", password: "offline", agreements: [] });
  assert.deepEqual(
    s.calls.map((c) => c.url),
    ["/v1/sports", "/v1/regions", "/v1/auth/signup"],
  );
  assert.ok(s.calls.every((c) => !c.headers.Authorization));
  assert.deepEqual(JSON.parse(s.calls[2].data), {
    nickname: "example",
    password: "offline",
  });
});
test("concurrent expiry rotates once and logout uses rotated token", async () => {
  const s = setup();
  await Promise.all([s.getMyPosts(), s.getMyParticipations()]);
  await s.logout();
  assert.equal(s.calls.filter((c) => c.url.endsWith("/reissue")).length, 1);
  assert.equal(s.calls.at(-1).headers.Authorization, "Bearer fresh");
  assert.equal(JSON.parse(s.calls.at(-1).data).refreshToken, "new");
});
test("restored session refreshes before join and accepts null room", async () => {
  const s = setup();
  s.state.accessToken = null;
  assert.equal((await s.joinMeeting(52)).chatRoomId, null);
  assert.equal(s.calls[1].url, "/v1/posts/52/participations");
  assert.equal(s.calls[1].headers.Authorization, "Bearer fresh");
  await assert.rejects(s.joinMeeting(53), { code: "JOIN_UNKNOWN" });
});
test("multipart includes file", async () => {
  const s = setup();
  s.state.accessToken = "fresh";
  const image = await s.uploadMeetingImage({
    name: "local.png",
    uri: "file:///local.png",
    type: "image/png",
  });
  assert.equal(s.calls[0].url, "/v1/posts/images");
  assert.ok(s.calls[0].data.has("file"));
  assert.equal(image.imageUrl, "/example.png");
});
test("web uploads send the real file, not the native file object", async (t) => {
  t.mock.method(globalThis, "fetch", async (uri) => {
    assert.equal(uri, "blob:local");
    return new Response(new Blob(["photo bytes"], { type: "image/png" }));
  });
  const s = setup("web");
  s.state.accessToken = "fresh";
  const photo = { uri: "blob:local", type: "image/png" };
  await s.uploadMeetingImage({ ...photo, name: "meeting.png" });
  await s.uploadProfileImage(photo);
  await s.uploadClubImage(photo);
  const sent = s.calls.map((c) => [c.url, c.data.get("file")]);
  for (const [, file] of sent) {
    assert.ok(file instanceof File);
    assert.equal(await file.text(), "photo bytes");
    assert.equal(file.type, "image/png");
  }
  assert.deepEqual(
    sent.map(([url, file]) => url + " " + file.name),
    [
      "/v1/posts/images meeting.png",
      "/v1/me/profile-image profile.png",
      "/v1/clubs/images club.png",
    ],
  );
  assert.ok(s.calls.every((c) => c.timeout === 60000));
});

test("late unauthorized response cannot replay a join on a different account", async () => {
  const s = setup();
  const pending = s.joinMeeting(52);
  await Promise.resolve();
  s.state.generation++;
  await assert.rejects(pending);
  assert.equal(s.calls.length, 1);
});
