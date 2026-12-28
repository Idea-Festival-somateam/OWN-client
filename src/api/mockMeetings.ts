import { mockPostingClub } from "./postClubs";
import type {
  CancelParticipationResponse,
  CreatePostRequest,
  JoinPostResponse,
  MyParticipationItem,
  MyParticipationsParams,
  MyPostsParams,
  PageResponse,
  Participant,
  PostConditions,
  PostDetail,
  PostListParams,
  PostSummary,
  RegionOption,
  SportOption,
  UpdatePostRequest,
  UpdateScheduleRequest,
  UpdateScheduleResponse,
} from "@/types/meeting";

import { ApiError } from "@/api/client";

const conditions: PostConditions = {
  levelMin: null,
  levelMax: null,
  gender: null,
  ageMin: null,
  ageMax: null,
};

const me: Participant = {
  userId: 100,
  nickname: "나",
  profileImageUrl: null,
  isAuthor: false,
};

const author: Participant = {
  userId: 101,
  nickname: "달리기좋아",
  profileImageUrl: null,
  isAuthor: true,
};

const member: Participant = {
  userId: 102,
  nickname: "운동메이트",
  profileImageUrl: null,
  isAuthor: false,
};

// 테스트용 일정 생성
function makeDate(days: number, hour: number, minute = 0) {
  const date = new Date();

  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);

  return date.toISOString();
}

// 테스트용 모집글
const posts: PostDetail[] = [
  {
    postId: 1,
    title: "퇴근 후 가볍게 3km",
    sport: "RUNNING",
    sportOther: null,
    region: "12240",
    place: "상무공원",
    startAt: makeDate(3, 19, 30),
    endAt: makeDate(3, 20, 30),
    deadlineAt: makeDate(3, 19, 30),
    deadlineCustom: false,
    capacity: 6,
    confirmedCount: 3,
    status: "OPEN",
    closedReason: null,
    conditions,
    thumbnailUrl: null,
    author,
    description: "함께 가볍게 달리실 분들을 모집합니다.",
    imageUrls: [],
    participants: [author, me, member],
    myParticipation: "CONFIRMED",
    joinable: {
      available: false,
      reason: null,
    },
    chatRoomId: 1,
    createdAt: makeDate(-2, 12),
  },
  {
    postId: 2,
    title: "초보 배드민턴 한 게임",
    sport: "BADMINTON",
    sportOther: null,
    region: "12240",
    place: "풍암동 체육관",
    startAt: makeDate(5, 14),
    endAt: makeDate(5, 16),
    deadlineAt: makeDate(5, 14),
    deadlineCustom: false,
    capacity: 4,
    confirmedCount: 2,
    status: "OPEN",
    closedReason: null,
    conditions,
    thumbnailUrl: null,
    author,
    description: "초보자도 환영합니다!",
    imageUrls: [],
    participants: [author, me],
    myParticipation: "CONFIRMED",
    joinable: {
      available: false,
      reason: null,
    },
    chatRoomId: 2,
    createdAt: makeDate(-1, 12),
  },
  {
    postId: 3,
    title: "주말 아침 농구",
    sport: "BASKETBALL",
    sportOther: null,
    region: "12300",
    place: "용봉동 농구장",
    startAt: makeDate(7, 9),
    endAt: makeDate(7, 11),
    deadlineAt: makeDate(7, 9),
    deadlineCustom: false,
    capacity: 8,
    confirmedCount: 2,
    status: "OPEN",
    closedReason: null,
    conditions,
    thumbnailUrl: null,
    author: me,
    description: "주말 아침에 함께 농구해요.",
    imageUrls: [],
    participants: [{ ...me, isAuthor: true }, member],
    myParticipation: "AUTHOR",
    joinable: {
      available: false,
      reason: "OWN_POST",
    },
    chatRoomId: 3,
    createdAt: makeDate(-3, 12),
  },
  {
    postId: 4,
    title: "함께하는 저녁 러닝",
    sport: "RUNNING",
    sportOther: null,
    region: "12240",
    place: "상무공원",
    startAt: makeDate(-5, 19),
    endAt: makeDate(-5, 20),
    deadlineAt: makeDate(-5, 19),
    deadlineCustom: false,
    capacity: 2,
    confirmedCount: 2,
    status: "ENDED",
    closedReason: null,
    conditions,
    thumbnailUrl: null,
    author,
    description: "함께하는 저녁 러닝 모임입니다.",
    imageUrls: [],
    participants: [author, me],
    myParticipation: "CONFIRMED",
    joinable: {
      available: false,
      reason: "POST_NOT_OPEN",
    },
    chatRoomId: 4,
    createdAt: makeDate(-10, 12),
  },

  // 모집글 삭제 테스트용 모임
  {
    postId: 5,
    title: "주말 저녁 러닝",
    sport: "RUNNING",
    sportOther: null,
    region: "12240",
    place: "상무공원",
    startAt: makeDate(10, 18),
    endAt: makeDate(10, 19),
    deadlineAt: makeDate(10, 18),
    deadlineCustom: false,
    capacity: 6,
    confirmedCount: 1,
    status: "OPEN",
    closedReason: null,
    conditions,
    thumbnailUrl: null,
    author: me,
    description: "주말 저녁에 함께 가볍게 달려요.",
    imageUrls: [],
    participants: [{ ...me, isAuthor: true }],
    myParticipation: "AUTHOR",
    joinable: {
      available: false,
      reason: "OWN_POST",
    },
    chatRoomId: 5,
    createdAt: makeDate(-1, 12),
  },
];

let nextPostId = Math.max(0, ...posts.map((post) => post.postId)) + 1;

let nextChatRoomId =
  Math.max(0, ...posts.map((post) => post.chatRoomId ?? 0)) + 1;

// 네트워크 응답 지연 테스트
const delay = (ms = 300) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

// 원본 Mock 데이터가 외부에서 수정되지 않도록 복사
function copy<T>(data: T): T {
  return JSON.parse(JSON.stringify(data));
}

// 페이지네이션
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

// 상세 데이터를 목록 데이터로 변환
function toSummary(post: PostDetail): PostSummary {
  const {
    description,
    imageUrls,
    participants,
    myParticipation,
    joinable,
    chatRoomId,
    createdAt,
    ...summary
  } = post;

  return summary;
}

// 모집글 찾기
function findPost(postId: number): PostDetail {
  const post = posts.find((item) => item.postId === postId);

  if (!post) {
    throw new ApiError("POST_NOT_FOUND", "모임을 찾을 수 없습니다.");
  }

  return post;
}

function editablePost(postId: number) {
  const post = findPost(postId);
  if (post.author.userId !== me.userId) {
    throw new ApiError("NOT_POST_AUTHOR", "모임장만 수정할 수 있습니다.");
  }
  if (post.status !== "OPEN" && post.status !== "CLOSED") {
    throw new ApiError("POST_NOT_EDITABLE", "수정할 수 없는 모임입니다.");
  }
  return post;
}

export const mockMeetings = {
  // 모집글 목록·검색
  async getPosts(params: PostListParams = {}) {
    await delay();

    const q = params.q?.trim().toLowerCase();
    const day = (post: PostDetail) =>
      new Date(new Date(post.startAt).getTime() + 9 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);

    const levels = ["ENTRY", "BEGINNER", "INTERMEDIATE", "ADVANCED"];
    const canJoin = ({ conditions: { levelMin, levelMax } }: PostDetail) => {
      if (!params.level) return true;
      const mine = levels.indexOf(params.level);
      return (
        (!levelMin || mine >= levels.indexOf(levelMin)) &&
        (!levelMax || mine <= levels.indexOf(levelMax))
      );
    };

    const items = posts.filter(
      (post) =>
        (params.status === "ALL"
          ? post.status !== "CANCELLED"
          : post.status === (params.status ?? "OPEN")) &&
        (!q || post.title.toLowerCase().includes(q)) &&
        (!params.sport || params.sport.split(",").includes(post.sport)) &&
        (!params.region || params.region.split(",").includes(post.region)) &&
        canJoin(post) &&
        (!params.dateFrom || day(post) >= params.dateFrom) &&
        (!params.dateTo || day(post) <= params.dateTo),
    );
    if (params.sort === "DEADLINE_SOON") {
      items.sort((a, b) => Date.parse(a.deadlineAt) - Date.parse(b.deadlineAt));
    }

    return copy(paginate(items.map(toSummary), params.page, params.size));
  },

  // 팔로우한 사람들의 모집글
  async getFollowingPosts(
    params: Pick<PostListParams, "page" | "size"> = {},
  ): Promise<PageResponse<PostSummary>> {
    await delay();

    return paginate<PostSummary>([], params.page, params.size);
  },

  // 모임 생성
  async createMeeting(data: CreatePostRequest): Promise<PostDetail> {
    await delay();

    const now = Date.now();
    const startAt = new Date(data.startAt).getTime();
    const endAt = new Date(data.endAt).getTime();

    const deadlineAt = new Date(data.deadlineAt ?? data.startAt).getTime();

    // 제목 확인
    if (!data.title.trim() || data.title.length > 40) {
      throw new ApiError("INVALID_REQUEST", "제목은 1~40자로 입력해 주세요.");
    }

    // 운동 일정 확인
    if (
      !Number.isFinite(startAt) ||
      !Number.isFinite(endAt) ||
      !Number.isFinite(deadlineAt) ||
      startAt <= now ||
      startAt > now + 30 * 24 * 60 * 60 * 1000 ||
      endAt <= startAt ||
      deadlineAt > startAt ||
      deadlineAt <= now
    ) {
      throw new ApiError("INVALID_SCHEDULE", "운동 일정을 다시 확인해 주세요.");
    }

    // 모집 인원 확인
    if (
      !Number.isInteger(data.capacity) ||
      data.capacity < 2 ||
      data.capacity > 50
    ) {
      throw new ApiError(
        "INVALID_CAPACITY",
        "모집 인원은 2~50명으로 설정해 주세요.",
      );
    }

    // 모임 설명 확인
    if (data.description.length > 1000) {
      throw new ApiError(
        "INVALID_REQUEST",
        "모임 설명은 1000자 이하로 입력해 주세요.",
      );
    }

    // 이미지 개수 확인
    if ((data.imageUrls?.length ?? 0) > 3) {
      throw new ApiError(
        "TOO_MANY_IMAGES",
        "이미지는 최대 3장까지 등록할 수 있어요.",
      );
    }

    // 기타 운동 종목 확인
    if (
      data.sport === "OTHER" &&
      (!data.sportOther ||
        data.sportOther.trim().length < 2 ||
        data.sportOther.trim().length > 20)
    ) {
      throw new ApiError(
        "INVALID_REQUEST",
        "운동 종목을 2~20자로 입력해 주세요.",
      );
    }

    const newPost: PostDetail = {
      postId: nextPostId++,

      title: data.title.trim(),
      sport: data.sport,

      sportOther: data.sport === "OTHER" ? data.sportOther : null,

      region: data.region,
      place: data.place,

      startAt: data.startAt,
      endAt: data.endAt,

      deadlineAt: data.deadlineAt ?? data.startAt,

      deadlineCustom: data.deadlineAt !== null,

      capacity: data.capacity,
      confirmedCount: 1,

      status: "OPEN",
      closedReason: null,

      ...(data.clubId === mockPostingClub.clubId
        ? {
            club: { clubId: data.clubId, name: mockPostingClub.name },
            joinScope: data.joinScope,
          }
        : {}),
      conditions: copy(data.conditions),

      thumbnailUrl: data.imageUrls?.[0] ?? null,

      author: {
        userId: me.userId,
        nickname: me.nickname,
        profileImageUrl: me.profileImageUrl,
      },

      description: data.description,
      imageUrls: [...(data.imageUrls ?? [])],

      participants: [
        {
          ...me,
          isAuthor: true,
        },
      ],

      myParticipation: "AUTHOR",

      joinable: {
        available: false,
        reason: "OWN_POST",
      },

      chatRoomId: nextChatRoomId++,

      createdAt: new Date().toISOString(),
    };

    // 생성한 모임을 Mock 데이터에 추가
    posts.unshift(newPost);

    return copy(newPost);
  },
  // 운동 종목 조회
  async getSports(): Promise<SportOption[]> {
    await delay();

    return [
      { code: "RUNNING", name: "러닝" },
      { code: "BASKETBALL", name: "농구" },
      { code: "BADMINTON", name: "배드민턴" },
      { code: "SOCCER", name: "축구" },
      { code: "FUTSAL", name: "풋살" },
      { code: "TENNIS", name: "테니스" },
      { code: "TABLE_TENNIS", name: "탁구" },
      { code: "CYCLING", name: "자전거" },
      { code: "HIKING", name: "등산" },
      { code: "SWIMMING", name: "수영" },
      { code: "FITNESS", name: "헬스" },
      { code: "VOLLEYBALL", name: "배구" },
      { code: "CLIMBING", name: "클라이밍" },
      { code: "OTHER", name: "기타" },
    ];
  },

  // 지역 조회
  async getRegions(): Promise<RegionOption[]> {
    await delay();

    return [
      { code: "12210", name: "광주 동구" },
      { code: "12240", name: "광주 서구" },
      { code: "12270", name: "광주 남구" },
      { code: "12300", name: "광주 북구" },
      { code: "12330", name: "광주 광산구" },
    ];
  },

  // 내가 만든 모임 조회
  async getMyPosts(params?: MyPostsParams): Promise<PageResponse<PostSummary>> {
    await delay();

    const items = posts
      .filter((post) => post.author.userId === me.userId)
      .filter((post) => (params?.status ? post.status === params.status : true))
      .map(toSummary);

    return copy(paginate(items, params?.page, params?.size));
  },

  // 그 사람이 주최한 모임 조회 (모집 취소된 글은 뺀다)
  async getHostedPosts(
    userId: number,
    params: Pick<PostListParams, "page" | "size"> = {},
  ): Promise<PageResponse<PostSummary>> {
    await delay();

    const items = posts
      .filter((post) => post.author.userId === userId)
      .filter((post) => post.status !== "CANCELLED")
      .map(toSummary);

    return copy(paginate(items, params.page, params.size));
  },

  // 내가 참가한 모임 조회
  async getMyParticipations(
    params?: MyParticipationsParams,
  ): Promise<PageResponse<MyParticipationItem>> {
    await delay();

    const scope = params?.scope ?? "UPCOMING";

    const items = posts
      .filter(
        (post) =>
          post.myParticipation === "CONFIRMED" ||
          post.myParticipation === "CANCELLED",
      )
      .filter((post) => {
        const cancelled =
          post.myParticipation === "CANCELLED" || post.status === "CANCELLED";

        if (scope === "CANCELLED") {
          return cancelled;
        }

        if (scope === "PAST") {
          return !cancelled && post.status === "ENDED";
        }

        return !cancelled && post.status !== "ENDED";
      })
      .map((post): MyParticipationItem => ({
        participationId: post.postId,

        status:
          post.myParticipation === "CANCELLED" ? "CANCELLED" : "CONFIRMED",

        post: toSummary(post),

        chatRoomId:
          post.myParticipation === "CANCELLED" || post.status === "CANCELLED"
            ? null
            : post.chatRoomId,
      }));

    return copy(paginate(items, params?.page, params?.size));
  },

  // 모임 상세 조회
  async getMeetingDetail(postId: number): Promise<PostDetail> {
    await delay();

    return copy(findPost(postId));
  },

  async updateMeeting(
    postId: number,
    data: UpdatePostRequest,
  ): Promise<PostDetail> {
    await delay();
    const post = editablePost(postId);
    if (data.capacity !== undefined && data.capacity < post.confirmedCount) {
      throw new ApiError(
        "CAPACITY_BELOW_CONFIRMED",
        "확정 인원보다 정원이 적습니다.",
      );
    }
    Object.assign(post, copy(data));
    if (data.capacity !== undefined) {
      if (post.capacity === post.confirmedCount) {
        post.status = "CLOSED";
        post.closedReason = "CAPACITY";
      } else if (
        post.closedReason === "CAPACITY" &&
        Date.parse(post.deadlineAt) > Date.now()
      ) {
        post.status = "OPEN";
        post.closedReason = null;
      }
    }
    return copy(post);
  },

  async updateMeetingSchedule(
    postId: number,
    data: UpdateScheduleRequest,
  ): Promise<UpdateScheduleResponse> {
    await delay();
    const post = editablePost(postId);
    const { reopen, deadlineAt, ...schedule } = data;
    const deadline = deadlineAt ?? data.startAt;
    const expired = Date.parse(deadline) <= Date.now();
    const canReopen =
      post.closedReason === "DEADLINE" &&
      !expired &&
      post.capacity > post.confirmedCount;
    if (canReopen && reopen == null) {
      throw new ApiError(
        "REOPEN_DECISION_REQUIRED",
        "모집 재개 여부를 선택해 주세요.",
      );
    }
    Object.assign(post, schedule, {
      deadlineAt: deadline,
      deadlineCustom: deadlineAt !== null,
    });
    const reopened = canReopen && reopen === true;
    if (expired) {
      post.status = "CLOSED";
      post.closedReason = "DEADLINE";
    } else if (reopened) {
      post.status = "OPEN";
      post.closedReason = null;
    }
    return { post: copy(post), reopened };
  },

  // 참가자 목록 조회
  async getMeetingParticipants(postId: number): Promise<Participant[]> {
    await delay();

    return copy(findPost(postId).participants);
  },

  // 모집 취소
  async cancelMeeting(postId: number): Promise<PostDetail> {
    await delay();

    const post = findPost(postId);

    // 모임장 확인
    if (post.author.userId !== me.userId) {
      throw new ApiError(
        "NOT_POST_AUTHOR",
        "모임장만 모집을 취소할 수 있습니다.",
      );
    }

    // 모임 시작 여부 확인
    if (new Date(post.startAt).getTime() <= Date.now()) {
      throw new ApiError("POST_ALREADY_STARTED", "이미 시작된 모임입니다.");
    }

    // 취소 가능 상태 확인
    if (post.status === "CANCELLED" || post.status === "ENDED") {
      throw new ApiError("POST_NOT_EDITABLE", "취소할 수 없는 모임입니다.");
    }

    // 모임장 외 참가자 확인
    if (post.confirmedCount <= 1) {
      throw new ApiError(
        "POST_HAS_NO_PARTICIPANTS",
        "참가자가 없는 모임은 삭제해 주세요.",
      );
    }

    // 모집 상태 변경
    post.status = "CANCELLED";
    post.closedReason = null;
    post.chatRoomId = null;

    post.joinable = {
      available: false,
      reason: "POST_NOT_OPEN",
    };

    return copy(post);
  },

  // 참가 신청. 서버처럼 검증하고 통과하면 바로 확정한다.
  async joinMeeting(postId: number): Promise<JoinPostResponse> {
    await delay();

    const post = findPost(postId);

    // 이미 확정된 사람이 다시 요청하면 기존 참가 정보를 준다 (재시도해도 안전)
    if (post.myParticipation !== "CONFIRMED") {
      if (post.author.userId === me.userId) {
        throw new ApiError("OWN_POST", "내가 만든 모임에는 참가할 수 없어요.");
      }
      if (post.status !== "OPEN") {
        throw new ApiError("POST_NOT_OPEN", "모집 중인 모임이 아니에요.");
      }
      if (new Date(post.deadlineAt).getTime() <= Date.now()) {
        throw new ApiError("DEADLINE_PASSED", "모집 마감 시간이 지났어요.");
      }
      if (post.confirmedCount >= post.capacity) {
        throw new ApiError("CAPACITY_FULL", "정원이 다 찼어요.");
      }

      post.myParticipation = "CONFIRMED";
      post.confirmedCount += 1;
      post.participants = [
        ...post.participants.filter((p) => p.userId !== me.userId),
        me,
      ];
      post.chatRoomId ??= nextChatRoomId++;

      // 이번 참가로 정원이 다 차면 마감한다
      if (post.confirmedCount >= post.capacity) {
        post.status = "CLOSED";
        post.closedReason = "CAPACITY";
      }
      post.joinable = { available: false, reason: "ALREADY_JOINED" };
    }

    return copy({
      participationId: post.postId,
      status: "CONFIRMED",
      post: {
        postId: post.postId,
        status: post.status,
        closedReason: post.closedReason,
        confirmedCount: post.confirmedCount,
        capacity: post.capacity,
      },
      chatRoomId: post.chatRoomId,
    });
  },

  // 참가 취소
  async cancelParticipation(
    postId: number,
  ): Promise<CancelParticipationResponse> {
    await delay();

    const post = findPost(postId);

    // 이미 취소된 경우에는 기존 결과 반환
    if (post.myParticipation !== "CANCELLED") {
      // 참가 여부 확인
      if (post.myParticipation !== "CONFIRMED") {
        throw new ApiError("NOT_PARTICIPATING", "참가 중인 모임이 아닙니다.");
      }

      // 참가 취소 기한 확인
      if (new Date(post.deadlineAt).getTime() <= Date.now()) {
        throw new ApiError(
          "CANCEL_DEADLINE_PASSED",
          "참가 취소 가능 시간이 지났습니다.",
        );
      }

      // 취소 또는 종료된 모임 확인
      if (post.status === "CANCELLED" || post.status === "ENDED") {
        throw new ApiError(
          "POST_NOT_OPEN",
          "참가를 취소할 수 없는 모임입니다.",
        );
      }

      // 참가 상태 변경
      post.myParticipation = "CANCELLED";
      post.confirmedCount -= 1;
      post.chatRoomId = null;

      // 참가자 목록에서 나 제거
      post.participants = post.participants.filter(
        (participant) => participant.userId !== me.userId,
      );

      // 정원 초과로 마감된 모임 다시 모집
      if (post.status === "CLOSED" && post.closedReason === "CAPACITY") {
        post.status = "OPEN";
        post.closedReason = null;
      }

      // 재참가 가능 여부 변경
      post.joinable = {
        available: post.status === "OPEN",
        reason: post.status === "OPEN" ? null : "POST_NOT_OPEN",
      };
    }

    return copy({
      status: "CANCELLED",
      post: {
        postId: post.postId,
        status: post.status,
        closedReason: post.closedReason,
        confirmedCount: post.confirmedCount,
        capacity: post.capacity,
      },
    });
  },

  // 모집글 삭제
  async deleteMeeting(postId: number): Promise<void> {
    await delay();

    const post = findPost(postId);

    // 모임장인지 확인
    if (post.author.userId !== me.userId) {
      throw new ApiError(
        "NOT_POST_AUTHOR",
        "모임장만 모집글을 삭제할 수 있어요.",
      );
    }

    // 이미 시작된 모임인지 확인
    if (new Date(post.startAt).getTime() <= Date.now()) {
      throw new ApiError(
        "POST_ALREADY_STARTED",
        "이미 시작된 모임은 삭제할 수 없어요.",
      );
    }

    // 삭제할 수 없는 상태인지 확인
    if (post.status === "CANCELLED" || post.status === "ENDED") {
      throw new ApiError("POST_NOT_EDITABLE", "삭제할 수 없는 모임이에요.");
    }

    // 모임장 외 참가자가 있는지 확인
    if (post.confirmedCount > 1) {
      throw new ApiError(
        "POST_HAS_PARTICIPANTS",
        "참가자가 있는 모임은 모집 취소를 이용해 주세요.",
      );
    }

    // Mock 배열에서 해당 모임 제거
    const index = posts.findIndex((item) => item.postId === postId);

    posts.splice(index, 1);
  },
};
