import { api, USE_MOCK } from "@/api/client";
import { mockProfile } from "@/api/mockProfile";
import type { MyProfile, ProfileUpdate, UserPublic } from "@/types/user";

type Me = Omit<MyProfile, "ageGroup" | "genderPublic" | "agePublic"> & {
  visibility: {
    genderPublic: boolean;
    agePublic: boolean;
    regionPublic: boolean;
  };
};
export async function savePreferences(body: Partial<ProfileUpdate>) {
  const { data } = await api.get<Me>("/v1/me");
  await api.put("/v1/me/preferences", {
    regions: body.regions ?? data.regions,
    sports: body.sports ?? data.sports,
    preferredTimes: body.preferredTimes ?? data.preferredTimes,
  });
}
export async function getMyProfile(): Promise<MyProfile> {
  if (USE_MOCK) return mockProfile.me();
  const { data } = await api.get<Me>("/v1/me");
  return { ...data, ...data.visibility, ageGroup: null, bio: data.bio ?? "" };
}

export async function updateMyProfile(body: Partial<ProfileUpdate>) {
  if (USE_MOCK) return mockProfile.update(body);
  const { nickname, bio, genderPublic, agePublic } = body;
  if (nickname !== undefined || bio !== undefined)
    await api.patch("/v1/me/profile", { nickname, bio });
  if (body.regions || body.sports || body.preferredTimes)
    await savePreferences(body);
  if (genderPublic !== undefined || agePublic !== undefined)
    await api.patch("/v1/me/visibility", { genderPublic, agePublic });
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
  const { data } = await api.get<UserPublic>(`/v1/users/${userId}`);
  return { ...data, regions: data.regions ?? [], bio: data.bio ?? "" };
}
