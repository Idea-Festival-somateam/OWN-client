import { api } from "@/api/client";
import type { PostDetail } from "@/types/meeting";

export const audienceLabels = {
  SIMILAR_CLUBS: "비슷한 클럽",
  MATCHING_USERS: "조건이 맞는 개인",
  CLUB_MEMBERS: "내 클럽 멤버",
  FOLLOWERS: "내 팔로워",
};
export type Audience = keyof typeof audienceLabels;
export type Draft = { message: string; aiGenerated: boolean };
export type Receipt = Draft & {
  sentAt: string;
  auto: boolean;
  userCount: number;
  clubCount: number;
};
export type Promotion = {
  autoEnabled: boolean;
  sent: Receipt | null;
  audiences: { type: Audience; available: boolean; expectedCount: number }[];
};
const path = (id: number) => `/v1/posts/${id}/promotion`;
export async function getPromotion(id: number) {
  return (await api.get<Promotion>(path(id))).data;
}
export async function getDraft(id: number) {
  return (await api.post<Draft>(path(id) + "/draft")).data;
}
export async function sendPromotion(
  id: number,
  audiences: Audience[],
  message: string,
) {
  return (
    await api.post<Receipt>(path(id), { audiences, message: message.trim() })
  ).data;
}
export async function setAuto(id: number, enabled: boolean) {
  return (await api.put<Promotion>(path(id) + "/auto", { enabled })).data;
}
export async function extendDeadline(id: number, deadlineAt: string) {
  return (await api.post<PostDetail>(`/v1/posts/${id}/extend`, { deadlineAt }))
    .data;
}
