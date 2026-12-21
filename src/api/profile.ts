import { api, USE_MOCK } from "@/api/client";
import { mockProfile } from "@/api/mockProfile";
import type { MyProfile, ProfileUpdate, UserPublic } from "@/types/user";

// 주의: 명세 '2. 프로필'을 받기 전까지 경로와 모양은 모두 임시다.
export async function getMyProfile(): Promise<MyProfile> {
  if (USE_MOCK) return mockProfile.me();
  const { data } = await api.get<MyProfile>("/v1/users/me");
  return data;
}

export async function updateMyProfile(body: Partial<ProfileUpdate>) {
  if (USE_MOCK) return mockProfile.update(body);
  await api.patch("/v1/users/me", body);
}

export async function uploadProfileImage(file: { uri: string; type: string }) {
  if (USE_MOCK) return mockProfile.update({ profileImageUrl: file.uri });
  const form = new FormData();
  const name = file.type === "image/png" ? "profile.png" : "profile.jpg";
  // React Native의 FormData는 파일을 { uri, name, type } 모양으로 받는다.
  form.append("image", { uri: file.uri, name, type: file.type } as unknown as Blob);
  await api.post("/v1/users/me/profile-image", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
}

export async function getUser(userId: number): Promise<UserPublic> {
  if (USE_MOCK) return mockProfile.user(userId);
  const { data } = await api.get<UserPublic>(`/v1/users/${userId}`);
  return data;
}
