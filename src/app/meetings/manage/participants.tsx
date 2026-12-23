import { useClock } from "@/api/useClock";
import { toApiError } from "@/api/client";
import { getMeetingDetail, getMeetingParticipants } from "@/api/meetings";
import { attendanceShortText } from "@/utils/gameRecord";
import type { Participant, PostDetail } from "@/types/meeting";

import { Ionicons } from "@expo/vector-icons";
import {
  Stack,
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// 기본 프로필 배경색
const PROFILE_COLORS = ["#E8F2FF", "#FFF0ED", "#F1E9FA", "#E6EBD9", "#F1E5D8"];

function ParticipantProfile({
  participant,
  index,
}: {
  participant: Participant;
  index: number;
}) {
  const [imageError, setImageError] = useState(false);

  const color = participant.isAuthor
    ? "#E8F2FF"
    : PROFILE_COLORS[(index + 1) % PROFILE_COLORS.length];

  const initial = Array.from(participant.nickname.trim())[0] || "?";

  return (
    <View style={[styles.profile, { backgroundColor: color }]}>
      {participant.profileImageUrl && !imageError ? (
        <Image
          source={{ uri: participant.profileImageUrl }}
          style={styles.profileImage}
          resizeMode="cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <Text style={styles.profileText}>{initial}</Text>
      )}
    </View>
  );
}

export default function ParticipantsScreen() {
  const clock = useClock();
  const router = useRouter();

  const params = useLocalSearchParams<{
    postId?: string;
  }>();

  const postId = Number(params.postId);

  const [meeting, setMeeting] = useState<PostDetail | null>(null);

  const [participants, setParticipants] = useState<Participant[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const [reloadKey, setReloadKey] = useState(0);
  const revision = useRef(0);
  const reload = () => {
    revision.current += 1;
    setReloadKey(revision.current);
  };

  // 모임 상세 정보 및 참가자 목록 조회
  useFocusEffect(
    useCallback(() => {
      let active = true;
      const isCurrent = () => active && revision.current === reloadKey;

      const loadParticipants = async () => {
        setLoading(true);
        setError(null);

        try {
          if (!Number.isSafeInteger(postId) || postId <= 0) {
            if (isCurrent()) {
              setError("올바르지 않은 모임 정보입니다.");
            }

            return;
          }

          // 두 API를 동시에 호출
          const [meetingData, participantData] = await Promise.all([
            getMeetingDetail(postId),
            getMeetingParticipants(postId),
          ]);

          if (isCurrent()) {
            setMeeting(meetingData);

            // 모임장이 목록의 가장 위에 표시되도록 정렬
            const sortedParticipants = [...participantData].sort(
              (a, b) => Number(b.isAuthor) - Number(a.isAuthor),
            );

            setParticipants(sortedParticipants);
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

      void loadParticipants();

      return () => {
        active = false;
      };
    }, [postId, reloadKey]),
  );

  // 새로고침
  const handleRefresh = () => {
    reload();
  };

  // 로딩 화면
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />

        <View style={styles.loadingHeader}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color="#141619" />
          </Pressable>

          <Text style={styles.title}>참가자 현황</Text>
        </View>

        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#141619" />

          <Text style={styles.loadingText}>참가자 정보를 불러오고 있어요.</Text>
        </View>
      </SafeAreaView>
    );
  }

  // 오류 화면
  if (error || !meeting) {
    return (
      <SafeAreaView style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />

        <View style={styles.loadingHeader}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color="#141619" />
          </Pressable>

          <Text style={styles.title}>참가자 현황</Text>
        </View>

        <View style={styles.centerContainer}>
          <Ionicons name="alert-circle-outline" size={42} color="#CCCCCC" />

          <Text style={styles.errorTitle}>
            참가자 정보를 불러오지 못했어요.
          </Text>

          <Text style={styles.loadingText}>
            {error || "모임을 찾을 수 없습니다."}
          </Text>

          <Pressable style={styles.retryButton} onPress={handleRefresh}>
            <Text style={styles.detailButtonText}>다시 시도하기</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // API 데이터 기반 참가 인원 계산
  const title = meeting.title;

  const participantCount = `${meeting.confirmedCount}/${meeting.capacity}명`;

  const remaining = Math.max(0, meeting.capacity - meeting.confirmedCount);

  const hasStarted = new Date(meeting.startAt).getTime() <= clock;

  // 모집 상태에 따른 안내 문구
  let countDescription = `참가 확정 · 남은 자리 ${remaining}명`;

  if (meeting.status === "CANCELLED") {
    countDescription = "모집이 취소된 모임이에요.";
  } else if (meeting.status === "ENDED") {
    countDescription = "종료된 모임이에요.";
  } else if (hasStarted) {
    countDescription = "이미 시작된 모임이에요.";
  } else if (meeting.status === "CLOSED") {
    countDescription = "모집이 마감되었어요.";
  }

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={handleRefresh} />
        }
      >
        {/* 헤더 */}
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color="#141619" />
          </Pressable>

          <Text style={styles.title}>참가자 현황</Text>

          <Text style={styles.subtitle}>{title}</Text>
        </View>

        {/* 참가 인원 */}
        <View style={styles.countCard}>
          <Text style={styles.countTitle}>{participantCount}</Text>

          <Text style={styles.countDescription}>{countDescription}</Text>
        </View>

        {/* 함께할 멤버 */}
        <View style={styles.memberSection}>
          <Text style={styles.sectionTitle}>함께할 멤버</Text>

          {participants.length > 0 ? (
            participants.map((participant, index) => (
              <Pressable
                key={participant.userId}
                accessibilityRole="button"
                accessibilityLabel={`${participant.nickname} 프로필`}
                style={styles.memberRow}
                onPress={() => router.push(`/users/${participant.userId}`)}
              >
                <ParticipantProfile
                  key={`${participant.userId}-${participant.profileImageUrl}`}
                  participant={participant}
                  index={index}
                />

                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>{participant.nickname}</Text>

                  <Text style={styles.memberRole}>
                    {participant.attendance
                      ? attendanceShortText(participant.attendance)
                      : participant.isAuthor
                        ? "모임장"
                        : "참가 확정"}
                  </Text>
                </View>
                {participant.attendance && participant.isAuthor && (
                  <Text style={styles.authorBadge}>작성자</Text>
                )}
                <Ionicons name="chevron-forward" size={16} color="#999999" />
              </Pressable>
            ))
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="people-outline" size={42} color="#CCCCCC" />

              <Text style={styles.emptyText}>표시할 참가자가 없어요.</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* 하단 버튼 */}
      <View style={styles.footer}>
        <Pressable style={styles.detailButton} onPress={() => router.back()}>
          <Text style={styles.detailButtonText}>모임 상세 보기</Text>
        </Pressable>
      </View>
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
    paddingTop: 8,
    paddingBottom: 30,
  },

  header: {
    marginBottom: 32,
  },

  backButton: {
    width: 32,
    height: 32,
    justifyContent: "center",
    marginBottom: 8,
  },

  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#141619",
  },

  subtitle: {
    fontSize: 12,
    color: "#999999",
    marginTop: 8,
  },

  countCard: {
    height: 80,
    borderRadius: 16,
    backgroundColor: "#F3F4F5",
    paddingHorizontal: 16,
    justifyContent: "center",
    marginBottom: 28,
  },

  countTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#141619",
  },

  countDescription: {
    fontSize: 11,
    color: "#999999",
    marginTop: 5,
  },

  memberSection: {
    marginTop: 0,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#141619",
    marginBottom: 18,
  },

  memberRow: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
    gap: 12,
  },

  profile: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  profileImage: {
    width: "100%",
    height: "100%",
  },

  profileText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#333333",
  },

  authorBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: "hidden",
    fontSize: 10,
    fontWeight: "700",
    color: "#F37448",
    backgroundColor: "#FFF0ED",
  },

  memberInfo: {
    flex: 1,
    justifyContent: "center",
    gap: 5,
  },

  memberName: {
    fontSize: 13,
    fontWeight: "600",
    color: "#141619",
  },

  memberRole: {
    fontSize: 10,
    color: "#999999",
  },

  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 24,
    backgroundColor: "#FFFFFF",
  },

  detailButton: {
    height: 44,
    borderRadius: 15,
    backgroundColor: "#111111",
    alignItems: "center",
    justifyContent: "center",
  },

  detailButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  loadingHeader: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },

  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },

  loadingText: {
    fontSize: 12,
    color: "#999999",
    marginTop: 14,
    textAlign: "center",
  },

  errorTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#141619",
    marginTop: 16,
  },

  retryButton: {
    backgroundColor: "#141619",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 20,
  },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 50,
  },

  emptyText: {
    fontSize: 12,
    color: "#999999",
    marginTop: 14,
  },
});
