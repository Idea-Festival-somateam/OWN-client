import { MenuRow } from "@/components/BottomSheet";
import { PostInfo } from "@/components/PostOptions";
import { toApiError } from "@/api/client";
import { cancelParticipation, getMeetingDetail } from "@/api/meetings";
import { useClock } from "@/api/useClock";
import { useRegions } from "@/hooks/useRegions";
import type { Level, PostDetail } from "@/types/meeting";
import { showAlert } from "@/utils/dialog";
import { useQueryClient } from "@tanstack/react-query";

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
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const SPORT_NAMES: Record<string, string> = {
  러닝: "러닝",
  농구: "농구",
  배드민턴: "배드민턴",
  축구: "축구",
  풋살: "풋살",
  테니스: "테니스",
  탁구: "탁구",
  자전거: "자전거",
  등산: "등산",
  수영: "수영",
  헬스: "헬스",
  요가: "요가",
  배구: "배구",
  클라이밍: "클라이밍",
  기타: "기타",
};

const LEVEL_NAMES: Record<Level, string> = {
  ENTRY: "입문",
  BEGINNER: "초급",
  INTERMEDIATE: "중급",
  ADVANCED: "고급",
};

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  const parts = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "numeric",
    day: "numeric",
    weekday: "short",
  }).formatToParts(date);

  const month = parts.find((part) => part.type === "month")?.value;

  const day = parts.find((part) => part.type === "day")?.value;

  const weekday = parts.find((part) => part.type === "weekday")?.value;

  return `${month}월 ${day}일 (${weekday})`;
}

function formatTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

function formatLevel(min: Level | null, max: Level | null) {
  if (min && max) {
    if (min === max) {
      return LEVEL_NAMES[min];
    }

    return `${LEVEL_NAMES[min]} ~ ${LEVEL_NAMES[max]}`;
  }

  if (min) {
    return `${LEVEL_NAMES[min]} 이상`;
  }

  if (max) {
    return `${LEVEL_NAMES[max]} 이하`;
  }

  return "실력 무관";
}

export default function MyMeetingDetailScreen() {
  const clock = useClock();
  const { labelOf } = useRegions();
  const cache = useQueryClient();
  const router = useRouter();

  const params = useLocalSearchParams<{
    postId?: string;
  }>();

  const postId = Number(params.postId);

  const [meeting, setMeeting] = useState<PostDetail | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const [reloadKey, setReloadKey] = useState(0);
  const revision = useRef(0);
  const reload = () => {
    revision.current += 1;
    setReloadKey(revision.current);
  };

  const [cancelModalVisible, setCancelModalVisible] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const submittingRef = useRef(false);

  // 모임 상세 정보 조회
  useFocusEffect(
    useCallback(() => {
      let active = true;
      const isCurrent = () => active && revision.current === reloadKey;

      const loadMeeting = async () => {
        setLoading(true);
        setError(null);
        setMeeting(null);

        try {
          if (!Number.isSafeInteger(postId) || postId <= 0) {
            if (isCurrent()) {
              setError("올바르지 않은 모임 정보입니다.");
            }

            return;
          }

          const data = await getMeetingDetail(postId);

          if (isCurrent()) {
            setMeeting(data);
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

      void loadMeeting();

      return () => {
        active = false;
      };
    }, [postId, reloadKey]),
  );

  // 로딩 화면
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />

        <View style={styles.loadingHeader}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color="#141619" />
          </Pressable>

          <Text style={styles.pageTitle}>모임 상세</Text>
        </View>

        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#141619" />

          <Text style={styles.loadingText}>모임 정보를 불러오고 있어요.</Text>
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

          <Text style={styles.pageTitle}>모임 상세</Text>
        </View>

        <View style={styles.centerContainer}>
          <Ionicons name="alert-circle-outline" size={42} color="#CCCCCC" />

          <Text style={styles.errorTitle}>모임 정보를 불러오지 못했어요.</Text>

          <Text style={styles.loadingText}>
            {error || "모임을 찾을 수 없습니다."}
          </Text>

          <Pressable style={styles.retryButton} onPress={() => reload()}>
            <Text style={styles.confirmCancelText}>다시 시도하기</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // API 데이터 가공
  const title = meeting.title;

  const meetingDate = formatDate(meeting.startAt);

  const startTime = formatTime(meeting.startAt);

  const endTime = formatTime(meeting.endAt);

  const date = `${meetingDate} · ${startTime}`;

  const meetingTime = `${startTime} - ${endTime}`;

  // 서버 지역 이름에 시·도가 붙어 있다 (예: 광주 북구, 서울 강남구)
  const location = `${labelOf(meeting.region)} ${meeting.place}`.trim();

  const sport =
    meeting.sport === "OTHER"
      ? meeting.sportOther || "기타"
      : SPORT_NAMES[meeting.sport] || meeting.sport;

  const participants = `${meeting.confirmedCount}/${meeting.capacity}명`;

  const level = formatLevel(
    meeting.conditions.levelMin,
    meeting.conditions.levelMax,
  );

  // 모임 및 참가 상태
  const isRecruitmentCancelled = meeting.status === "CANCELLED";

  const isParticipationCancelled = meeting.myParticipation === "CANCELLED";

  const isEnded = meeting.status === "ENDED";

  const isConfirmed = meeting.myParticipation === "CONFIRMED";

  const deadlinePassed = new Date(meeting.deadlineAt).getTime() <= clock;

  const canCancel =
    isConfirmed &&
    !isRecruitmentCancelled &&
    !isParticipationCancelled &&
    !isEnded &&
    !deadlinePassed;

  const canChat =
    isConfirmed &&
    !isRecruitmentCancelled &&
    !isParticipationCancelled &&
    meeting.chatRoomId !== null;

  let statusText = "참가 상태 확인";

  let subtitle = "모임 정보를 확인해 주세요.";

  let guideText = "";

  if (isRecruitmentCancelled) {
    statusText = "모집 취소";
    subtitle = "모임 모집이 취소되었어요.";
    guideText = "취소된 모임의 정보를 확인할 수 있어요.";
  } else if (isParticipationCancelled) {
    statusText = "참가 취소";
    subtitle = "참가가 취소된 운동이에요.";
    guideText = "다른 운동 모임에도 참여해 보세요.";
  } else if (isEnded) {
    statusText = "종료";
    subtitle = "종료된 운동 모임이에요.";
    guideText = "함께했던 운동 모임이에요.";
  } else if (isConfirmed) {
    statusText = "참가 확정";
    subtitle = "참가가 확정된 운동이에요.";
    guideText = "모임 친구들과 채팅으로 준비물을 확인해요.";
  }

  // 채팅방 이동
  const handleChat = () => {
    if (!canChat) {
      return;
    }

    if (meeting.chatRoomId && meeting.chatRoomId > 0)
      router.push(`/chats/${meeting.chatRoomId}`);
  };

  // 모임 장소 확인
  const handleLocation = async () => {
    try {
      await Linking.openURL(
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`,
      );
    } catch {
      showAlert("오류", "Google 지도를 열 수 없습니다.");
    }
  };

  // 바텀시트 닫기
  const closeModal = () => {
    if (!submittingRef.current) {
      setCancelModalVisible(false);
    }
  };

  // 참가 취소 API
  const handleCancel = async () => {
    if (!canCancel || submittingRef.current) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);

    try {
      const result = await cancelParticipation(postId);
      void cache.invalidateQueries({ queryKey: ["posts"] });
      void cache.invalidateQueries({ queryKey: ["post", String(postId)] });

      setCancelModalVisible(false);

      router.replace({
        pathname: "/meetings/manage/participation-cancel-complete",
        params: {
          postId: String(postId),
          title,
          date,
          location,
          sport,
          participants: `${result.post.confirmedCount}/${result.post.capacity}명`,
        },
      });
    } catch (error) {
      setCancelModalVisible(false);

      showAlert("참가 취소 결과를 확인해 주세요.", toApiError(error).message);

      reload();
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 뒤로 가기 */}
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#141619" />
        </Pressable>

        {/* 화면 제목 */}
        <Text style={styles.pageTitle}>모임 상세</Text>

        <Text style={styles.subtitle}>{subtitle}</Text>

        {/* 참가 상태 */}
        <View
          style={[
            styles.statusContainer,
            (isRecruitmentCancelled || isParticipationCancelled || isEnded) &&
              styles.inactiveStatus,
          ]}
        >
          <Text style={styles.statusText}>{statusText}</Text>
        </View>

        {/* 모임 제목 */}
        <View style={styles.meetingHeader}>
          <PostInfo post={meeting} detail />
          <Text style={styles.meetingTitle}>{title}</Text>

          <Text style={styles.meetingSubtitle}>
            {sport} · {level} · 모임장 {meeting.author.nickname}
          </Text>
        </View>

        {/* 모임 정보 */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>일정</Text>

            <Text style={styles.infoValue}>{meetingDate}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>시간</Text>

            <Text style={styles.infoValue}>{meetingTime}</Text>
          </View>

          <Pressable style={styles.infoRow} onPress={handleLocation}>
            <Text style={styles.infoLabel}>장소</Text>

            <View style={styles.locationValue}>
              <Text style={styles.infoValue}>{location}</Text>

              <Ionicons name="chevron-forward" size={17} color="#141619" />
            </View>
          </Pressable>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>모임 인원</Text>

            <Text style={styles.infoValue}>{participants}</Text>
          </View>
        </View>

        {!!meeting.club && meeting.status !== "CANCELLED" && isConfirmed && (
          <MenuRow
            label="출석 기록"
            onPress={() =>
              router.push({
                pathname: "/meetings/manage/attendance",
                params: { postId: String(meeting.postId) },
              })
            }
          />
        )}

        {/* 안내 문구 */}
        <Text style={styles.guideText}>{guideText}</Text>

        {isConfirmed &&
          !isRecruitmentCancelled &&
          !isEnded &&
          deadlinePassed && (
            <Text style={styles.deadlineText}>
              참가 취소 가능 시간이 지났어요.
            </Text>
          )}
      </ScrollView>

      {/* 하단 버튼 */}
      {(canChat || canCancel) && (
        <View style={styles.footer}>
          {canChat && (
            <Pressable style={styles.chatButton} onPress={handleChat}>
              <Text style={styles.chatButtonText}>채팅방으로 이동</Text>
            </Pressable>
          )}

          {canCancel && (
            <Pressable
              style={styles.cancelButton}
              onPress={() => setCancelModalVisible(true)}
            >
              <Text style={styles.cancelButtonText}>참가 취소하기</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* 참가 취소 확인 바텀시트 */}
      {cancelModalVisible && (
        <Modal
          visible={true}
          transparent={true}
          animationType="slide"
          onRequestClose={closeModal}
        >
          <View style={styles.modalOverlay}>
            <Pressable style={styles.modalBackground} onPress={closeModal} />

            <View style={styles.bottomSheet}>
              <View style={styles.sheetHandle} />

              <Text style={styles.sheetTitle}>참가를 취소할까요?</Text>

              <Text style={styles.sheetDescription}>
                취소하면 모임 참가 상태가 변경돼요.
                {"\n"}
                취소된 모임은 모임 정책에 따라 재참여할 수 있어요.
              </Text>

              {/* 모임 정보 카드 */}
              <View style={styles.cancelSummary}>
                <Text style={styles.summaryTitle} numberOfLines={1}>
                  {title}
                </Text>

                <Text style={styles.summaryDescription}>
                  {date} · {location}
                </Text>
              </View>

              {/* 참가 취소 확정 */}
              <Pressable
                style={[
                  styles.confirmCancelButton,
                  submitting && styles.disabledButton,
                ]}
                disabled={submitting}
                onPress={handleCancel}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmCancelText}>참가 취소하기</Text>
                )}
              </Pressable>

              {/* 돌아가기 */}
              <Pressable
                style={styles.continueButton}
                disabled={submitting}
                onPress={closeModal}
              >
                <Text style={styles.continueText}>계속 참가하기</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  scrollContent: {
    paddingHorizontal: 26,
    paddingTop: 10,
    paddingBottom: 30,
  },

  backButton: {
    width: 32,
    height: 35,
    justifyContent: "center",
    marginBottom: 12,
  },

  pageTitle: {
    fontSize: 26,
    fontWeight: "700",
    color: "#141619",
  },

  subtitle: {
    fontSize: 14,
    color: "#999999",
    marginTop: 12,
  },

  statusContainer: {
    alignSelf: "flex-start",
    minWidth: 112,
    height: 38,
    borderRadius: 24,
    backgroundColor: "#FFF0ED",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 42,
  },

  inactiveStatus: {
    backgroundColor: "#F3F4F5",
  },

  statusText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333333",
  },

  meetingHeader: {
    marginTop: 28,
    marginBottom: 40,
  },

  meetingTitle: {
    fontSize: 25,
    fontWeight: "700",
    color: "#141619",
  },

  meetingSubtitle: {
    fontSize: 13,
    color: "#888888",
    marginTop: 16,
  },

  infoCard: {
    backgroundColor: "#F3F4F5",
    borderRadius: 18,
    paddingHorizontal: 19,
    paddingVertical: 24,
    minHeight: 245,
    justifyContent: "space-between",
  },

  infoRow: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },

  infoLabel: {
    fontSize: 14,
    color: "#999999",
  },

  infoValue: {
    fontSize: 14,
    fontWeight: "700",
    color: "#141619",
    textAlign: "right",
    flexShrink: 1,
  },

  locationValue: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 5,
  },

  guideText: {
    fontSize: 14,
    color: "#999999",
    marginTop: 44,
  },

  deadlineText: {
    fontSize: 12,
    color: "#999999",
    marginTop: 14,
  },

  footer: {
    paddingHorizontal: 26,
    paddingTop: 12,
    paddingBottom: 22,
    backgroundColor: "#FFFFFF",
  },

  chatButton: {
    height: 54,
    borderRadius: 17,
    backgroundColor: "#111111",
    alignItems: "center",
    justifyContent: "center",
  },

  chatButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  cancelButton: {
    height: 58,
    alignItems: "center",
    justifyContent: "center",
  },

  cancelButtonText: {
    fontSize: 14,
    color: "#999999",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.38)",
    justifyContent: "flex-end",
  },

  modalBackground: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },

  bottomSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 30,
    paddingTop: 12,
    paddingBottom: 28,
  },

  sheetHandle: {
    width: 40,
    height: 5,
    borderRadius: 5,
    backgroundColor: "#E5E5E5",
    alignSelf: "center",
    marginBottom: 38,
  },

  sheetTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#141619",
    marginBottom: 20,
  },

  sheetDescription: {
    fontSize: 12,
    lineHeight: 18,
    color: "#999999",
    marginBottom: 54,
  },

  cancelSummary: {
    backgroundColor: "#F3F4F5",
    borderRadius: 14,
    padding: 14,
    minHeight: 75,
    justifyContent: "center",
    marginBottom: 18,
  },

  summaryTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#141619",
  },

  summaryDescription: {
    fontSize: 10,
    color: "#999999",
    marginTop: 8,
  },

  confirmCancelButton: {
    height: 44,
    borderRadius: 13,
    backgroundColor: "#111111",
    alignItems: "center",
    justifyContent: "center",
  },

  confirmCancelText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },

  continueButton: {
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },

  continueText: {
    color: "#999999",
    fontSize: 12,
  },

  disabledButton: {
    opacity: 0.5,
  },

  loadingHeader: {
    paddingHorizontal: 26,
    paddingTop: 10,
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
});
