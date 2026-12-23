import { ApiError } from "@/api/client";
import { mockProfile } from "@/api/mockProfile";
import { useSession } from "@/stores/session";
import type {
  ClubApplicant,
  ClubDetail,
  ClubJoinResult,
  ClubListParams,
  ClubMember,
  ClubRole,
  ClubSummary,
  CreateClubRequest,
  KickedMember,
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
  {
    clubId: 7,
    name: "용봉 테니스 클럽",
    sport: "TENNIS",
    sportOther: null,
    region: "12300",
    imageUrl: null,
    memberCount: 18,
    capacity: 40,
    joinType: "INSTANT",
    description: "용봉동 시립 코트에서 평일 저녁에 쳐요.",
    leader: leader(306, "서브에이스"),
    myRole: "NONE",
    myJoinRequest: null,
    joinable: { available: false, reason: "CLUB_KICKED" },
    createdAt: daysFromNow(-3),
  },
];

// 강퇴된 클럽. 다시 가입할 수 없다.
const kicked = new Set([7]);

/** 지금 가입하거나 신청할 수 있는지 (계약의 joinable 규칙) */
function joinableOf(club: ClubDetail): ClubDetail["joinable"] {
  if (club.myRole !== "NONE" && club.myRole !== null) return null;
  if (club.myJoinRequest?.status === "PENDING" && club.joinType === "APPROVAL")
    return null;
  if (kicked.has(club.clubId))
    return { available: false, reason: "CLUB_KICKED" };
  if (club.joinType === "INSTANT" && club.memberCount >= club.capacity)
    return { available: false, reason: "CLUB_FULL" };
  return { available: true, reason: null };
}

let nextRequestId = 100;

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
  // 내가 클럽장인 클럽은 지금 로그인한 사람의 것으로 보여준다.
  if (club.myRole === "LEADER")
    club.leader = leader(mockProfile.currentId(), "나");
  return club;
}

const NAMES =
  "하이클리어 네트앞 드라이브 주말민턴 푸시장인 백핸드 스매시왕 새벽공기 오늘도5km 러닝메이트 천천히뛰기".split(
    " ",
  );
const ROLES: ClubRole[] = ["LEADER", "STAFF", "MEMBER"];

// 멤버 목록은 처음 볼 때 멤버 수에 맞춰 만든다. 그 뒤로 인원은 이 목록의 길이다.
const memberLists = new Map<number, ClubMember[]>();
function membersOf(club: ClubDetail) {
  const found = memberLists.get(club.clubId);
  if (found) return found;
  const me = club.myRole === "MEMBER" || club.myRole === "STAFF";
  const list: ClubMember[] = [
    { ...club.leader, role: "LEADER", joinedAt: club.createdAt },
  ];
  for (let i = 0; list.length < club.memberCount - (me ? 1 : 0); i++)
    list.push({
      userId: club.clubId * 1000 + i,
      nickname: NAMES[i] ?? `메이트${i + 1}`,
      profileImageUrl: null,
      role: i < 2 ? "STAFF" : "MEMBER",
      joinedAt: new Date(
        Date.parse(club.createdAt) + (i + 1) * 60 * 60 * 1000,
      ).toISOString(),
    });
  if (me) list.push(myMember(club.myRole as ClubRole));
  memberLists.set(club.clubId, list);
  return list;
}
const myMember = (role: ClubRole): ClubMember => ({
  ...leader(mockProfile.currentId(), "나"),
  role,
  joinedAt: new Date().toISOString(),
});

const applicants = new Map<number, ClubApplicant[]>([
  [
    2,
    ["민턴초보", "라켓왕", "스매시"].map((nickname, i) => ({
      requestId: 71 + i,
      user: leader(401 + i, nickname),
      createdAt: daysFromNow(-2 + i),
      expiresAt: daysFromNow(5 + i),
    })),
  ],
]);
const kickedLists = new Map<number, KickedMember[]>([
  [2, [{ ...leader(410, "노쇼왕"), kickedAt: daysFromNow(-3) }]],
]);

function managedClub(clubId: number, leaderOnly = false) {
  const club = findMockClub(clubId);
  if (leaderOnly && club.myRole !== "LEADER")
    throw new ApiError("NOT_CLUB_LEADER", "클럽장만 할 수 있어요.");
  if (club.myRole !== "LEADER" && club.myRole !== "STAFF")
    throw new ApiError("NOT_CLUB_STAFF", "클럽장과 운영진만 할 수 있어요.");
  return club;
}

function targetMember(club: ClubDetail, userId: number) {
  const target = membersOf(club).find((m) => m.userId === userId);
  if (!target)
    throw new ApiError("CLUB_MEMBER_NOT_FOUND", "클럽 멤버가 아니에요.");
  if (target.role === "LEADER")
    throw new ApiError("CANNOT_TARGET_LEADER", "클럽장에게는 할 수 없어요.");
  return target;
}

function takeApplicant(clubId: number, requestId: number) {
  const list = applicants.get(clubId) ?? [];
  const index = list.findIndex((a) => a.requestId === requestId);
  if (index < 0)
    throw new ApiError(
      "CLUB_JOIN_REQUEST_NOT_PENDING",
      "이미 처리된 신청이에요.",
    );
  return list.splice(index, 1)[0];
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

  async detail(clubId: number): Promise<ClubDetail> {
    await delay();
    const club = findMockClub(clubId);
    // 로그인하지 않았으면 내 상태는 모두 null이다.
    if (!useSession.getState().isLoggedIn)
      return copy({
        ...club,
        myRole: null,
        myJoinRequest: null,
        joinable: null,
      });
    return copy({ ...club, joinable: joinableOf(club) });
  },

  async join(clubId: number): Promise<ClubJoinResult> {
    await delay();
    const club = findMockClub(clubId);
    const result = (): ClubJoinResult => ({
      clubId,
      result: club.myRole === "NONE" ? "REQUESTED" : "JOINED",
      myRole: club.myRole ?? "NONE",
      joinRequest: copy(club.myJoinRequest),
    });
    // 이미 멤버거나 신청 중이면 지금 상태를 그대로 준다. 다시 눌러도 안전하다.
    if (club.myRole !== "NONE" && club.myRole !== null) return result();
    // 신청한 뒤 '바로 가입'으로 바뀐 클럽이면 다시 눌렀을 때 바로 가입된다.
    if (
      club.myJoinRequest?.status === "PENDING" &&
      club.joinType === "APPROVAL"
    )
      return result();
    if (kicked.has(clubId))
      throw new ApiError("CLUB_KICKED", "이 클럽에 가입할 수 없어요.");
    if (club.joinType === "INSTANT") {
      if (club.memberCount >= club.capacity)
        throw new ApiError("CLUB_FULL", "정원이 다 찼어요.");
      membersOf(club).push(myMember("MEMBER"));
      club.memberCount = membersOf(club).length;
      club.myRole = "MEMBER";
      club.myJoinRequest = null;
    } else {
      club.myJoinRequest = {
        requestId: nextRequestId++,
        status: "PENDING",
        createdAt: new Date().toISOString(),
        expiresAt: daysFromNow(7),
      };
    }
    return result();
  },

  async leave(clubId: number) {
    await delay();
    const club = findMockClub(clubId);
    if (club.myRole === "LEADER")
      throw new ApiError(
        "CLUB_LEADER_CANNOT_LEAVE",
        "클럽장은 바로 나갈 수 없어요.",
      );
    if (club.myRole === "NONE" || club.myRole === null)
      throw new ApiError("NOT_CLUB_MEMBER", "클럽 멤버가 아니에요.");
    memberLists.set(
      clubId,
      membersOf(club).filter((m) => m.userId !== mockProfile.currentId()),
    );
    club.memberCount = membersOf(club).length;
    club.myRole = "NONE";
  },

  async cancelJoinRequest(clubId: number) {
    await delay();
    const club = findMockClub(clubId);
    if (club.myJoinRequest?.status !== "PENDING")
      throw new ApiError(
        "CLUB_JOIN_REQUEST_NOT_FOUND",
        "기다리는 가입 신청이 없어요.",
      );
    club.myJoinRequest = null;
  },

  async members(clubId: number, page?: number, size?: number) {
    await delay();
    const club = findMockClub(clubId);
    if (club.myRole === "NONE" || club.myRole === null)
      throw new ApiError("NOT_CLUB_MEMBER", "클럽 멤버만 볼 수 있어요.");
    const list = [...membersOf(club)].sort(
      (a, b) =>
        ROLES.indexOf(a.role) - ROLES.indexOf(b.role) ||
        Date.parse(a.joinedAt) - Date.parse(b.joinedAt),
    );
    return copy(paginate(list, page, size));
  },

  async kick(clubId: number, userId: number) {
    await delay();
    const club = managedClub(clubId);
    const target = targetMember(club, userId);
    if (target.role === "STAFF" && club.myRole !== "LEADER")
      throw new ApiError(
        "NOT_CLUB_LEADER",
        "운영진은 클럽장만 내보낼 수 있어요.",
      );
    const list = membersOf(club);
    list.splice(list.indexOf(target), 1);
    club.memberCount = list.length;
    const { role: _role, joinedAt: _joinedAt, ...user } = target;
    kickedLists.set(clubId, [
      { ...user, kickedAt: new Date().toISOString() },
      ...(kickedLists.get(clubId) ?? []),
    ]);
  },

  async joinRequests(clubId: number, page?: number, size?: number) {
    await delay();
    managedClub(clubId);
    return copy(paginate(applicants.get(clubId) ?? [], page, size));
  },

  async approve(clubId: number, requestId: number) {
    await delay();
    const club = managedClub(clubId);
    if (club.memberCount >= club.capacity)
      throw new ApiError("CLUB_FULL", "정원이 다 찼어요.");
    const { user } = takeApplicant(clubId, requestId);
    membersOf(club).push({
      ...user,
      role: "MEMBER",
      joinedAt: new Date().toISOString(),
    });
    club.memberCount = membersOf(club).length;
    return { requestId, memberCount: club.memberCount };
  },

  async reject(clubId: number, requestId: number) {
    await delay();
    managedClub(clubId);
    takeApplicant(clubId, requestId);
  },

  async kickedMembers(clubId: number, page?: number, size?: number) {
    await delay();
    managedClub(clubId);
    return copy(paginate(kickedLists.get(clubId) ?? [], page, size));
  },

  async release(clubId: number, userId: number) {
    await delay();
    managedClub(clubId);
    kickedLists.set(
      clubId,
      (kickedLists.get(clubId) ?? []).filter((m) => m.userId !== userId),
    );
  },

  async setStaff(clubId: number, userId: number, staff: boolean) {
    await delay();
    targetMember(managedClub(clubId, true), userId).role = staff
      ? "STAFF"
      : "MEMBER";
  },

  async transfer(clubId: number, userId: number) {
    await delay();
    const club = managedClub(clubId, true);
    const target = targetMember(club, userId);
    for (const member of membersOf(club))
      if (member.role === "LEADER") member.role = "MEMBER";
    target.role = "LEADER";
    club.leader = leader(target.userId, target.nickname);
    club.myRole = "MEMBER";
  },

  async disband(clubId: number) {
    await delay();
    clubs.splice(clubs.indexOf(managedClub(clubId, true)), 1);
  },
};
