import type {
  PostSummary,
  Level,
  PostConditions,
  CreatePostRequest,
} from "@/types/meeting";
export function canManagePost(
  post: PostSummary,
  author: boolean,
  role?: string,
) {
  if (!post.joinScope && !post.club) return author;
  return !!post.club && (role === "LEADER" || (role === "STAFF" && author));
}

export function postOptions(
  input: {
    clubId?: string;
    joinScope?: string;
    attendance?: string;
    levelBasis?: string;
    sport: string;
  },
  level: Level | null,
): Pick<CreatePostRequest, "clubId" | "joinScope" | "conditions"> {
  const rate = Number(input.attendance);
  const conditions: PostConditions = {
    levelMin: level,
    levelMax: level,
    gender: null,
    ageMin: null,
    ageMax: null,
  };
  if (rate === 50 || rate === 70 || rate === 90)
    conditions.attendanceRateMin = rate;
  if (level && input.sport !== "OTHER" && input.levelBasis === "OWN_LEVEL")
    conditions.levelBasis = "OWN_LEVEL";
  if (!input.clubId) return { conditions };
  return {
    conditions,
    clubId: Number(input.clubId),
    joinScope: input.joinScope === "ANYONE" ? "ANYONE" : "MEMBERS_ONLY",
  };
}
