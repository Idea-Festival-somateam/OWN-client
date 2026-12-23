import { ApiError } from "@/api/client";
import { mockClubs } from "@/api/mockClubs";
import type { Alliance, AllianceRequest } from "@/types/alliance";
import type { ClubSummary } from "@/types/club";
import type { PageResponse } from "@/types/meeting";

// 가짜 서버의 연합. 앱을 새로고침하면 초기화된다.
type Row = {
  id: number;
  clubId: number;
  otherId: number;
  direction: "RECEIVED" | "SENT";
  status: AllianceRequest["status"];
  at: number;
};
const DAY = 24 * 60 * 60 * 1000;
const iso = (ms: number) => new Date(ms).toISOString();
const row = (
  id: number,
  clubId: number,
  otherId: number,
  direction: Row["direction"],
  status: Row["status"],
  daysAgo = 1,
): Row => ({
  id,
  clubId,
  otherId,
  direction,
  status,
  at: Date.now() - daysAgo * DAY,
});
// 내가 클럽장인 2번 클럽: 받은 요청 하나, 맺은 연합 하나로 시작한다.
let rows: Row[] = [
  row(41, 2, 6, "RECEIVED", "PENDING"),
  row(40, 2, 7, "SENT", "ACCEPTED", 5),
];

const page = <T>(content: T[]): PageResponse<T> => ({
  content,
  page: 0,
  size: 50,
  totalElements: content.length,
  totalPages: 1,
  hasNext: false,
});
const clubOf = async (id: number): Promise<ClubSummary> =>
  mockClubs.detail(id);

export const mockAlliances = {
  list: async (clubId: number): Promise<PageResponse<Alliance>> =>
    page(
      await Promise.all(
        rows
          .filter((r) => r.clubId === clubId && r.status === "ACCEPTED")
          .map(async (r) => ({
            allianceId: r.id,
            club: await clubOf(r.otherId),
            alliedAt: iso(r.at),
          })),
      ),
    ),
  requests: async (
    clubId: number,
    direction: Row["direction"],
  ): Promise<PageResponse<AllianceRequest>> =>
    page(
      await Promise.all(
        rows
          .filter(
            (r) =>
              r.clubId === clubId &&
              r.direction === direction &&
              (direction === "SENT" || r.status === "PENDING"),
          )
          .map(async (r) => ({
            requestId: r.id,
            club: await clubOf(r.otherId),
            status: r.status,
            createdAt: iso(r.at),
            expiresAt: iso(r.at + 7 * DAY),
          })),
      ),
    ),
  request: async (clubId: number, otherId: number) => {
    const same = rows.filter(
      (r) => r.clubId === clubId && r.otherId === otherId,
    );
    if (same.some((r) => r.status === "ACCEPTED"))
      throw new ApiError("ALREADY_ALLIED", "이미 연합한 클럽이에요.");
    if (same.some((r) => r.status === "PENDING"))
      throw new ApiError(
        "ALLIANCE_REQUEST_ALREADY_PENDING",
        "이미 대기 중인 연합 요청이 있어요.",
      );
    const id = Math.max(0, ...rows.map((r) => r.id)) + 1;
    rows = [row(id, clubId, otherId, "SENT", "PENDING", 0), ...rows];
  },
  decide: async (
    clubId: number,
    requestId: number,
    decision: "accept" | "reject",
  ) => {
    const found = rows.find((r) => r.clubId === clubId && r.id === requestId);
    if (found?.status !== "PENDING")
      throw new ApiError(
        "ALLIANCE_REQUEST_NOT_PENDING",
        "이미 처리된 연합 요청이에요.",
      );
    found.status = decision === "accept" ? "ACCEPTED" : "REJECTED";
  },
  end: async (clubId: number, allianceId: number) => {
    rows = rows.filter((r) => !(r.clubId === clubId && r.id === allianceId));
  },
};
