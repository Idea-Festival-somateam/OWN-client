import type { ClubDetail, ClubJoinType, UpdateClubRequest } from "@/types/club";

export type ClubFields = {
  name: string;
  sport: string;
  sportOther: string;
  region: string;
  description: string;
  capacity: string;
  joinType: ClubJoinType;
};

export function initialFields(club?: ClubDetail): ClubFields {
  return {
    name: club?.name ?? "",
    sport: club?.sport ?? "",
    sportOther: club?.sportOther ?? "",
    region: club?.region ?? "",
    description: club?.description ?? "",
    capacity: String(club?.capacity ?? 30),
    joinType: club?.joinType ?? "APPROVAL",
  };
}

export const canEditClub = (role: ClubDetail["myRole"]) =>
  role === "LEADER" || role === "STAFF";

export function validateClub(fields: ClubFields, members: number) {
  const errors: Partial<Record<keyof ClubFields, string>> = {};
  const name = fields.name.replace(/^ +| +$/g, "");
  if (!/^[가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9_ ]{2,20}$/.test(name))
    errors.name = "한글, 영문, 숫자, 밑줄, 띄어쓰기로 2~20자를 입력해 주세요.";
  if (!fields.sport) errors.sport = "운동 종목을 골라 주세요.";
  const length = fields.sportOther.trim().length;
  if (fields.sport === "OTHER" && (length < 2 || length > 20))
    errors.sportOther = "종목 이름은 2~20자로 입력해 주세요.";
  if (!fields.region) errors.region = "활동 지역을 골라 주세요.";
  if (fields.description.length > 150)
    errors.description = "소개는 150자까지 쓸 수 있어요.";
  const capacity = Number(fields.capacity);
  if (!/^\d+$/.test(fields.capacity) || capacity < 2 || capacity > 100)
    errors.capacity = "정원은 2~100명으로 정해 주세요.";
  else if (capacity < members)
    errors.capacity = `지금 멤버 ${members}명보다 적게 줄일 수 없어요.`;
  return errors;
}

export function clubChanges(
  club: ClubDetail,
  fields: ClubFields,
  imageUrl: string | null,
) {
  const patch: UpdateClubRequest = {};
  if (fields.name.trim() !== club.name) patch.name = fields.name.trim();
  if (fields.description !== (club.description ?? ""))
    patch.description = fields.description.trim();
  if (fields.region !== club.region) patch.region = fields.region;
  if (Number(fields.capacity) !== club.capacity)
    patch.capacity = Number(fields.capacity);
  if (fields.joinType !== club.joinType) patch.joinType = fields.joinType;
  if (imageUrl !== club.imageUrl) patch.imageUrl = imageUrl ?? "";
  return patch;
}
