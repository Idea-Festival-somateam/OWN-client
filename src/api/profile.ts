import { api, USE_MOCK } from "@/api/client";
import { mockProfile } from "@/api/mockProfile";
import type {
  DayOfWeek,
  Gender,
  MyProfile,
  PreferredTime,
  ProfileUpdate,
  Region,
  SportLevel,
  TimeSlot,
  UserPublic,
  Visibility,
} from "@/types/user";
import { getAge } from "@/utils/validation";

// 명세 '2. 프로필'(Spring)에 맞춘 경로다.
//  GET   /v1/me                  내 정보
//  PATCH /v1/me/profile          닉네임·자기소개
//  PUT   /v1/me/preferences      지역·종목·선호 시간 (전체를 덮어쓴다)
//  PATCH /v1/me/visibility       성별·나이대·활동 지역 공개
//  POST  /v1/me/profile-image    사진 (파일 필드 이름: file)

const WEEKDAYS: DayOfWeek[] = ["MON", "TUE", "WED", "THU", "FRI"];
const WEEKEND: DayOfWeek[] = ["SAT", "SUN"];
const SLOTS: TimeSlot[] = ["MORNING", "AFTERNOON", "EVENING", "NIGHT"];

// 임시: 화면은 아직 '요일 + 시간대'를 따로 고른다. 서버는 '평일/주말 × 시간대' 조합이라
// 요일은 평일·주말 단위로만 저장된다. 화면을 조합 선택으로 바꾸면 이 변환은 없앤다.
function toPreferredTimes(
  days: DayOfWeek[],
  times: TimeSlot[],
): PreferredTime[] {
  const kinds: ("WEEKDAY" | "WEEKEND")[] = [];
  if (days.some((d) => WEEKDAYS.includes(d))) kinds.push("WEEKDAY");
  if (days.some((d) => WEEKEND.includes(d))) kinds.push("WEEKEND");
  return kinds.flatMap((kind) =>
    times.map((t) => `${kind}_${t}` as PreferredTime),
  );
}

function fromPreferredTimes(list: PreferredTime[]) {
  const days = new Set<DayOfWeek>();
  const times = new Set<TimeSlot>();
  for (const item of list) {
    const [kind, slot] = item.split("_") as ["WEEKDAY" | "WEEKEND", TimeSlot];
    (kind === "WEEKDAY" ? WEEKDAYS : WEEKEND).forEach((d) => days.add(d));
    if (SLOTS.includes(slot)) times.add(slot);
  }
  return { preferredDays: [...days], preferredTimes: [...times] };
}

type ServerMe = {
  userId: number;
  nickname: string;
  profileImageUrl: string | null;
  bio: string | null;
  birthDate: string | null;
  gender: Gender | null;
  visibility: Visibility;
  regions: Region[];
  sports: SportLevel[];
  preferredTimes: PreferredTime[];
  followerCount?: number;
  followingCount?: number;
};

function toMyProfile(me: ServerMe): MyProfile {
  const age = me.birthDate ? getAge(me.birthDate) : null;
  return {
    userId: me.userId,
    nickname: me.nickname,
    profileImageUrl: me.profileImageUrl,
    bio: me.bio ?? "",
    regions: me.regions,
    sports: me.sports,
    gender: me.gender,
    ageGroup: age === null ? null : Math.floor(age / 10) * 10,
    ...fromPreferredTimes(me.preferredTimes),
    genderPublic: me.visibility.genderPublic,
    agePublic: me.visibility.agePublic,
    regionPublic: me.visibility.regionPublic,
    followerCount: me.followerCount,
    followingCount: me.followingCount,
  };
}

export async function getMyProfile(): Promise<MyProfile> {
  if (USE_MOCK) return mockProfile.me();
  const { data } = await api.get<ServerMe>("/v1/me");
  return toMyProfile(data);
}

type Preferences = Pick<
  ProfileUpdate,
  "regions" | "sports" | "preferredDays" | "preferredTimes"
>;

/** 지역·종목·선호 시간을 저장한다. 서버가 전체를 덮어쓰므로 빠진 값은 현재 값으로 채운다. */
export async function savePreferences(patch: Partial<Preferences>) {
  const { regions, sports, preferredDays, preferredTimes } = patch;
  if (!regions && !sports && !preferredDays && !preferredTimes) return;

  const complete = !!regions && !!sports && !!preferredDays && !!preferredTimes;
  const base = complete ? null : await getMyProfile();

  await api.put("/v1/me/preferences", {
    regions: regions ?? base?.regions ?? [],
    sports: (sports ?? base?.sports ?? []).map((s) => ({
      sport: s.sport,
      sportOther: s.sportOther ?? null,
      level: s.level,
    })),
    preferredTimes: toPreferredTimes(
      preferredDays ?? base?.preferredDays ?? [],
      preferredTimes ?? base?.preferredTimes ?? [],
    ),
  });
}

export async function updateMyProfile(body: Partial<ProfileUpdate>) {
  if (USE_MOCK) return mockProfile.update(body);

  // 보낸 필드만 바뀐다. undefined인 필드는 JSON에서 빠진다.
  if (body.nickname !== undefined || body.bio !== undefined) {
    await api.patch("/v1/me/profile", {
      nickname: body.nickname,
      bio: body.bio,
    });
  }
  await savePreferences(body);
  if (body.genderPublic !== undefined || body.agePublic !== undefined) {
    await api.patch("/v1/me/visibility", {
      genderPublic: body.genderPublic,
      agePublic: body.agePublic,
    });
  }
}

/** 공개 설정. 보낸 필드만 바뀐다. */
export async function updateVisibility(patch: Partial<Visibility>) {
  if (USE_MOCK) return mockProfile.update(patch);
  await api.patch("/v1/me/visibility", patch);
}

export async function uploadProfileImage(file: { uri: string; type: string }) {
  if (USE_MOCK) return mockProfile.update({ profileImageUrl: file.uri });
  const form = new FormData();
  const name = file.type === "image/png" ? "profile.png" : "profile.jpg";
  // React Native의 FormData는 파일을 { uri, name, type } 모양으로 받는다.
  form.append("file", {
    uri: file.uri,
    name,
    type: file.type,
  } as unknown as Blob);
  await api.post("/v1/me/profile-image", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
}

export async function getUser(userId: number): Promise<UserPublic> {
  if (USE_MOCK) return mockProfile.user(userId);
  const { data } = await api.get<UserPublic & { regions: Region[] | null }>(
    `/v1/users/${userId}`,
  );
  // 본인이 비공개로 하면 regions가 null로 온다.
  return { ...data, regions: data.regions ?? [] };
}
