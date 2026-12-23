import { ApiError } from "@/api/client";
import type {
  ClubDetail,
  ClubListParams,
  ClubSummary,
  CreateClubRequest,
  UpdateClubRequest,
  MyClubItem,
} from "@/types/club";
import type { PageResponse } from "@/types/meeting";

// 서버 주소가 없을 때 쓰는 가짜 클럽. 앱을 새로고침하면 처음으로 돌아간다.

const delay = () => new Promise((resolve) => setTimeout(resolve, 200));
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const daysFromNow = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

const leader = (userId: number, nickname: string) => ({
  userId,
  nickname,
  profileImageUrl: null,
});

const clubs: ClubDetail[] = [
  {
    clubId: 1,
    name: "상무 러닝크루",
    sport: "RUNNING",
    sportOther: null,
    region: "12240",
    imageUrl: null,
    memberCount: 24,
    capacity: 50,
    joinType: "INSTANT",
    description: "매주 화·목 저녁 상무공원을 함께 달려요. 처음이어도 괜찮아요.",
    leader: leader(301, "새벽러너"),
    myRole: "MEMBER",
    myJoinRequest: null,
    joinable: null,
    createdAt: daysFromNow(-60),
  },
  {
    clubId: 2,
    name: "북구 셔틀콕",
    sport: "BADMINTON",
    sportOther: null,
    region: "12300",
    imageUrl: null,
    memberCount: 12,
    capacity: 30,
    joinType: "APPROVAL",
    description: "주말마다 칩니다. 초보도 환영해요.",
    leader: leader(100, "나"),
    myRole: "LEADER",
    myJoinRequest: null,
    joinable: null,
    createdAt: daysFromNow(-40),
  },
  {
    clubId: 3,
    name: "금남로 3대3 농구",
    sport: "BASKETBALL",
    sportOther: null,
    region: "12210",
    imageUrl: null,
    memberCount: 10,
    capacity: 10,
    joinType: "INSTANT",
    description: "퇴근 후 3대3 한 판. 자리가 나면 바로 들어올 수 있어요.",
    leader: leader(302, "덩크왕"),
    myRole: "NONE",
    myJoinRequest: null,
    joinable: { available: false, reason: "CLUB_FULL" },
    createdAt: daysFromNow(-30),
  },
  {
    clubId: 4,
    name: "봉선 조기축구",
    sport: "SOCCER",
    sportOther: null,
    region: "12270",
    imageUrl: null,
    memberCount: 16,
    capacity: 22,
    joinType: "APPROVAL",
    description: "남구 봉선동 구장에서 격주 일요일 아침에 차요.",
    leader: leader(303, "골키퍼"),
    myRole: "NONE",
    myJoinRequest: {
      requestId: 70,
      status: "PENDING",
      createdAt: daysFromNow(-1),
      expiresAt: daysFromNow(6),
    },
    joinable: null,
    createdAt: daysFromNow(-20),
  },
  {
    clubId: 5,
    name: "풍암호수 러너스",
    sport: "RUNNING",
    sportOther: null,
    region: "12240",
    imageUrl: null,
    memberCount: 8,
    capacity: 20,
    joinType: "APPROVAL",
    description: "풍암호수 한 바퀴부터 시작해요.",
    leader: leader(304, "호수러너"),
    myRole: "NONE",
    myJoinRequest: null,
    joinable: { available: true, reason: null },
    createdAt: daysFromNow(-10),
  },
  {
    clubId: 6,
    name: "치평 농구단",
    sport: "BASKETBALL",
    sportOther: null,
    region: "12240",
    imageUrl: null,
    memberCount: 14,
    capacity: 20,
    joinType: "INSTANT",
    description: "치평동 야외 코트에서 주말 오전에 모여요.",
    leader: leader(305, "리바운드"),
    myRole: "NONE",
    myJoinRequest: null,
    joinable: { available: true, reason: null },
    createdAt: daysFromNow(-5),
  },
];

// 목업 프로필의 관심 종목과 활동 지역 (맞춤 추천용)
const MY_SPORTS = ["RUNNING", "BASKETBALL"];
const MY_REGIONS = ["12240"];

function toSummary(club: ClubDetail): ClubSummary {
  const {
    description,
    leader: _leader,
    myRole,
    myJoinRequest,
    joinable,
    createdAt,
    ...summary
  } = club;
  return summary;
}

function paginate<T>(items: T[], page = 0, size = 20): PageResponse<T> {
  const totalElements = items.length;
  const totalPages = Math.ceil(totalElements / size);
  return {
    content: items.slice(page * size, (page + 1) * size),
    page,
    size,
    totalElements,
    totalPages,
    hasNext: page + 1 < totalPages,
  };
}

const newestFirst = (a: ClubDetail, b: ClubDetail) =>
  Date.parse(b.createdAt) - Date.parse(a.createdAt);

export function findMockClub(clubId: number) {
  const club = clubs.find((item) => item.clubId === clubId);
  if (!club) throw new ApiError("CLUB_NOT_FOUND", "클럽을 찾을 수 없어요.");
  return club;
}

function checkName(name: string, exceptId?: number) {
  const key = (value: string) => value.replaceAll(" ", "").toLowerCase();
  if (clubs.some((c) => c.clubId !== exceptId && key(c.name) === key(name))) {
    throw new ApiError(
      "CLUB_NAME_DUPLICATED",
      "이미 있는 이름이에요. 다른 이름을 써 주세요.",
    );
  }
}

export const mockClubs = {
  async create(input: CreateClubRequest) {
    await delay();
    checkName(input.name);
    const club: ClubDetail = {
      ...input,
      clubId: Math.max(0, ...clubs.map((c) => c.clubId)) + 1,
      memberCount: 1,
      leader: leader(100, "나"),
      myRole: "LEADER",
      myJoinRequest: null,
      joinable: null,
      createdAt: daysFromNow(0),
    };
    clubs.unshift(club);
    return copy(club);
  },

  async update(id: number, changes: UpdateClubRequest) {
    await delay();
    const club = findMockClub(id);
    if (club.myRole !== "LEADER" && club.myRole !== "STAFF") {
      throw new ApiError("NOT_CLUB_STAFF", "클럽장과 운영진만 바꿀 수 있어요.");
    }
    if (changes.name !== undefined) checkName(changes.name, id);
    if (changes.capacity !== undefined && changes.capacity < club.memberCount) {
      throw new ApiError(
        "CLUB_CAPACITY_BELOW_MEMBERS",
        "현재 멤버 수보다 적게 설정할 수 없어요.",
      );
    }
    Object.assign(club, changes);
    if (changes.description === "") club.description = null;
    if (changes.imageUrl === "") club.imageUrl = null;
    return copy(club);
  },

  async list(params: ClubListParams = {}) {
    await delay();
    const q = params.q?.trim().toLowerCase();
    const items = clubs
      .filter(
        (club) =>
          (!q || club.name.toLowerCase().includes(q)) &&
          (!params.sport || params.sport.split(",").includes(club.sport)) &&
          (!params.region || params.region.split(",").includes(club.region)),
      )
      .sort(newestFirst)
      .map(toSummary);
    return copy(paginate(items, params.page, params.size));
  },

  async recommended(page?: number, size?: number) {
    await delay();
    const items = clubs
      .filter(
        (club) =>
          MY_SPORTS.includes(club.sport) &&
          MY_REGIONS.includes(club.region) &&
          (club.myRole === "NONE" || club.myRole === null),
      )
      .sort(newestFirst)
      .map(toSummary);
    return copy(paginate(items, page, size));
  },

  async mine(status: "JOINED" | "PENDING", page?: number, size?: number) {
    await delay();
    const items: MyClubItem[] = clubs
      .filter((club) =>
        status === "JOINED"
          ? club.myRole !== "NONE" && club.myRole !== null
          : club.myJoinRequest?.status === "PENDING",
      )
      .map((club) => ({
        club: toSummary(club),
        myRole: status === "JOINED" ? (club.myRole ?? "NONE") : "NONE",
        joinedAt: status === "JOINED" ? club.createdAt : null,
        joinRequest: status === "PENDING" ? club.myJoinRequest : null,
      }));
    return copy(paginate(items, page, size));
  },

  async detail(clubId: number) {
    await delay();
    return copy(findMockClub(clubId));
  },
};
