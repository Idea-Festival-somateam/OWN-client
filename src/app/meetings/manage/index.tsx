import { PostInfo } from "@/components/PostOptions";
import { toApiError } from "@/api/client";
import { getMyParticipations, getMyPosts } from "@/api/meetings";
import BottomNavigation from "@/components/navigation/BottomNavigation";
import { useRegions } from "@/hooks/useRegions";
import type { PageResponse, PostSummary, Region } from "@/types/meeting";

import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type MeetingStatus = "참가한 모임" | "만든 모임" | "종료" | "취소";

interface Meeting {
  post: PostSummary;
  id: number;
  title: string;
  date: string;
  // 시·군·구 코드. 그릴 때 서버 지역 이름(예: 광주 북구)으로 바꾼다
  region: Region;
  place: string;
  sport: string;
  participants: string;
  status: MeetingStatus;
  emoji: string;
  imageColor: string;
  thumbnailUrl: string | null;
  isCreated: boolean;
  statusLabel: string;
}

const TABS: MeetingStatus[] = ["참가한 모임", "만든 모임", "종료", "취소"];

// 운동 종목별 표시 정보
const SPORT_INFO: Record<
  string,
  { name: string; emoji: string; color: string }
> = {
  RUNNING: {
    name: "러닝",
    emoji: "🏃",
    color: "#E6EBD9",
  },
  BADMINTON: {
    name: "배드민턴",
    emoji: "🏸",
    color: "#E9E5D8",
  },
  BASKETBALL: {
    name: "농구",
    emoji: "🏀",
    color: "#F1E5D8",
  },
  SOCCER: {
    name: "축구",
    emoji: "⚽",
    color: "#E6EBD9",
  },
  CYCLING: {
    name: "사이클",
    emoji: "🚲",
    color: "#E2E8F0",
  },
  HIKING: {
    name: "등산",
    emoji: "⛰️",
    color: "#E6EBD9",
  },
  FITNESS: {
    name: "헬스",
    emoji: "🏋️",
    color: "#E8E8E8",
  },
  TENNIS: {
    name: "테니스",
    emoji: "🎾",
    color: "#E6EBD9",
  },
  OTHER: {
    name: "기타",
    emoji: "🏅",
    color: "#F1E5D8",
  },
};

// 날짜 변환
function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "일정 미정";
  }

  const parts = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "numeric",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const getPart = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${getPart("month")}월 ${getPart("day")}일 (${getPart("weekday")}) · ${getPart("hour")}:${getPart("minute")}`;
}

// API 데이터를 화면 표시용 데이터로 변환
function toMeeting(
  post: PostSummary,
  status: MeetingStatus,
  isCreated: boolean,
): Meeting {
  const sportInfo = SPORT_INFO[post.sport] ?? {
    name: post.sport,
    emoji: "🏅",
    color: "#F1E5D8",
  };

  let statusLabel = "참가 확정";

  if (status === "취소") {
    statusLabel = post.status === "CANCELLED" ? "모집 취소" : "참가 취소";
  } else if (status === "종료") {
    statusLabel = "종료";
  } else if (isCreated) {
    statusLabel = post.status === "CLOSED" ? "모집 마감" : "모집 중";
  }

  return {
    post,
    id: post.postId,
    title: post.title,
    date: formatDate(post.startAt),
    region: post.region,
    place: post.place,
    sport: post.sport === "OTHER" ? post.sportOther || "기타" : sportInfo.name,
    participants: `${post.confirmedCount}/${post.capacity}명`,
    status,
    emoji: sportInfo.emoji,
    imageColor: sportInfo.color,
    thumbnailUrl: post.thumbnailUrl,
    isCreated,
    statusLabel,
  };
}

// 페이지네이션 전체 데이터 조회
async function fetchAllPages<T>(
  fetchPage: (page: number) => Promise<PageResponse<T>>,
): Promise<T[]> {
  const items: T[] = [];
  let page = 0;

  while (true) {
    const response = await fetchPage(page);

    items.push(...response.content);

    if (!response.hasNext) {
      break;
    }

    page += 1;
  }

  return items;
}

// 선택한 탭에 맞는 API 호출
async function fetchMeetings(tab: MeetingStatus): Promise<Meeting[]> {
  switch (tab) {
    case "참가한 모임": {
      const items = await fetchAllPages((page) =>
        getMyParticipations({
          scope: "UPCOMING",
          page,
          size: 20,
        }),
      );

      return items.map((item) => toMeeting(item.post, tab, false));
    }

    case "만든 모임": {
      const [openPosts, closedPosts] = await Promise.all([
        fetchAllPages((page) =>
          getMyPosts({
            status: "OPEN",
            page,
            size: 20,
          }),
        ),
        fetchAllPages((page) =>
          getMyPosts({
            status: "CLOSED",
            page,
            size: 20,
          }),
        ),
      ]);

      return [...openPosts, ...closedPosts].map((post) =>
        toMeeting(post, tab, true),
      );
    }

    case "종료": {
      const [participations, createdPosts] = await Promise.all([
        fetchAllPages((page) =>
          getMyParticipations({
            scope: "PAST",
            page,
            size: 20,
          }),
        ),
        fetchAllPages((page) =>
          getMyPosts({
            status: "ENDED",
            page,
            size: 20,
          }),
        ),
      ]);

      return [
        ...participations.map((item) => toMeeting(item.post, tab, false)),
        ...createdPosts.map((post) => toMeeting(post, tab, true)),
      ];
    }

    case "취소": {
      const [participations, createdPosts] = await Promise.all([
        fetchAllPages((page) =>
          getMyParticipations({
            scope: "CANCELLED",
            page,
            size: 20,
          }),
        ),
        fetchAllPages((page) =>
          getMyPosts({
            status: "CANCELLED",
            page,
            size: 20,
          }),
        ),
      ]);

      return [
        ...participations.map((item) => toMeeting(item.post, tab, false)),
        ...createdPosts.map((post) => toMeeting(post, tab, true)),
      ];
    }
  }
}

export default function MyMeetingsScreen() {
  const router = useRouter();
  const { labelOf } = useRegions();

  const { tab: requestedTab } = useLocalSearchParams<{ tab?: string }>();
  const activeTab = TABS.find((tab) => tab === requestedTab) ?? "참가한 모임";

  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const revision = useRef(0);
  const reload = () => {
    revision.current += 1;
    setReloadKey(revision.current);
  };

  // 탭 변경 또는 화면 복귀 시 데이터 다시 조회
  useFocusEffect(
    useCallback(() => {
      let active = true;
      const isCurrent = () => active && revision.current === reloadKey;

      const loadMeetings = async () => {
        setLoading(true);
        setError(null);
        setMeetings([]);

        try {
          const data = await fetchMeetings(activeTab);

          if (isCurrent()) {
            setMeetings(data);
          }
        } catch (error) {
          if (isCurrent()) {
            setError(toApiError(error).message);
          }
        } finally {
          if (isCurrent()) {
            setLoading(false);
          }
        }
      };

      void loadMeetings();

      return () => {
        active = false;
      };
    }, [activeTab, reloadKey]),
  );

  const handleRefresh = () => {
    reload();
  };

  const handleMeetingPress = (meeting: Meeting) => {
    // 현재 선택한 탭을 기준으로 상세 페이지 결정
    const isCreated =
      activeTab === "만든 모임"
        ? true
        : activeTab === "참가한 모임"
          ? false
          : meeting.isCreated;

    router.push({
      pathname: isCreated
        ? "/meetings/manage/detail"
        : "/meetings/manage/my-detail",
      params: {
        postId: String(meeting.id),
        title: meeting.title,
        date: meeting.date,
        location: `${labelOf(meeting.region)} ${meeting.place}`.trim(),
        sport: meeting.sport,
        participants: meeting.participants,
        status: meeting.status,
      },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={handleRefresh} />
        }
      >
        <View style={styles.header}>
          <Text style={styles.title}>내 모임</Text>

          <Text style={styles.subtitle}>
            참가 중인 운동과 내가 만든 모임을 확인해요.
          </Text>
        </View>

        <View style={styles.tabContainer}>
          {TABS.map((tab) => {
            const selected = activeTab === tab;

            return (
              <Pressable
                key={tab}
                style={[styles.tab, selected && styles.selectedTab]}
                onPress={() => router.setParams({ tab })}
              >
                <Text
                  style={[styles.tabText, selected && styles.selectedTabText]}
                >
                  {tab}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {activeTab === "참가한 모임" ? "다가오는 운동" : activeTab}
          </Text>

          <Text style={styles.meetingCount}>
            {loading || error ? "-" : `${meetings.length}개`}
          </Text>
        </View>

        {loading ? (
          <View style={styles.emptyContainer}>
            <ActivityIndicator size="large" color="#141619" />

            <Text style={styles.emptyDescription}>모임을 불러오고 있어요.</Text>
          </View>
        ) : error ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="alert-circle-outline" size={42} color="#CCCCCC" />

            <Text style={styles.emptyTitle}>모임을 불러오지 못했어요.</Text>

            <Text style={styles.emptyDescription}>{error}</Text>

            <Pressable style={styles.retryButton} onPress={handleRefresh}>
              <Text style={styles.retryButtonText}>다시 시도하기</Text>
            </Pressable>
          </View>
        ) : meetings.length > 0 ? (
          meetings.map((meeting) => (
            <Pressable
              key={`${meeting.isCreated}-${meeting.id}`}
              style={styles.meetingCard}
              onPress={() => handleMeetingPress(meeting)}
            >
              <View
                style={[
                  styles.meetingImage,
                  {
                    backgroundColor: meeting.imageColor,
                  },
                ]}
              >
                {meeting.thumbnailUrl ? (
                  <Image
                    source={{ uri: meeting.thumbnailUrl }}
                    style={styles.thumbnail}
                    resizeMode="cover"
                  />
                ) : (
                  <Text style={styles.meetingEmoji}>{meeting.emoji}</Text>
                )}
              </View>

              <View style={styles.meetingInfo}>
                <PostInfo post={meeting.post} />
                <View style={styles.meetingTitleRow}>
                  <Text style={styles.meetingTitle} numberOfLines={1}>
                    {meeting.title}
                  </Text>

                  <Ionicons name="chevron-forward" size={18} color="#999999" />
                </View>

                <Text style={styles.meetingDate}>{meeting.date}</Text>

                <Text style={styles.meetingLocation}>
                  {meeting.sport} ·{" "}
                  {`${labelOf(meeting.region)} ${meeting.place}`.trim()}
                </Text>

                <Text style={styles.participantText}>
                  {meeting.statusLabel} · {meeting.participants}
                </Text>
              </View>
            </Pressable>
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-outline" size={42} color="#CCCCCC" />

            <Text style={styles.emptyTitle}>아직 모임이 없어요.</Text>

            <Text style={styles.emptyDescription}>
              {activeTab === "취소"
                ? "취소된 모임이 없어요."
                : activeTab === "종료"
                  ? "종료된 모임이 없어요."
                  : "새로운 운동 모임에 참여해 보세요!"}
            </Text>
          </View>
        )}

        <Pressable
          style={styles.recommendButton}
          onPress={() =>
            Alert.alert("모임 찾기", "모임 탐색 화면은 추후 연결할 예정이에요.")
          }
        >
          <Text style={styles.recommendText}>다른 운동 모임도 찾아볼까요?</Text>

          <Ionicons name="chevron-forward" size={18} color="#141619" />
        </Pressable>
      </ScrollView>

      <BottomNavigation activeTab="my" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
  },

  header: {
    marginBottom: 32,
  },

  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#141619",
  },

  subtitle: {
    fontSize: 13,
    color: "#999999",
    marginTop: 8,
  },

  tabContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 38,
    gap: 6,
  },

  tab: {
    flex: 1,
    height: 38,
    borderRadius: 24,
    backgroundColor: "#F4F5F6",
    justifyContent: "center",
    alignItems: "center",
  },

  selectedTab: {
    backgroundColor: "#141619",
  },

  tabText: {
    fontSize: 11,
    color: "#666666",
    fontWeight: "500",
  },

  selectedTabText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: "#141619",
  },

  meetingCount: {
    fontSize: 12,
    color: "#999999",
  },

  meetingCard: {
    flexDirection: "row",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
    gap: 12,
  },

  meetingImage: {
    width: 76,
    height: 76,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  thumbnail: {
    width: "100%",
    height: "100%",
  },

  meetingEmoji: {
    fontSize: 34,
  },

  meetingInfo: {
    flex: 1,
    justifyContent: "center",
  },

  meetingTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  meetingTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: "#141619",
  },

  meetingDate: {
    fontSize: 11,
    color: "#999999",
    marginTop: 7,
  },

  meetingLocation: {
    fontSize: 11,
    color: "#777777",
    marginTop: 5,
  },

  participantText: {
    fontSize: 11,
    color: "#333333",
    fontWeight: "600",
    marginTop: 6,
  },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 65,
  },

  emptyTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#333333",
    marginTop: 16,
  },

  emptyDescription: {
    fontSize: 12,
    color: "#999999",
    marginTop: 8,
    textAlign: "center",
  },

  retryButton: {
    backgroundColor: "#141619",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 20,
  },

  retryButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  recommendButton: {
    marginTop: 32,
    minHeight: 58,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: "#F3F4F5",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  recommendText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#141619",
  },
});
