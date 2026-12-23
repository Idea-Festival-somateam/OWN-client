import { MenuRow } from "@/components/BottomSheet";
import { PostInfo } from "@/components/PostOptions";
import { PromotionActions } from "@/components/promotion/Actions";
import { canManagePost } from "@/utils/postOptions";
import { usePostRole } from "@/api/postClubs";
import { toApiError } from "@/api/client";
import {
  cancelMeeting,
  deleteMeeting,
  getMeetingDetail,
  joinMeeting,
} from "@/api/meetings";
import { useClock } from "@/api/useClock";
import { useRegions } from "@/hooks/useRegions";
import type { Level, PostDetail, PostStatus } from "@/types/meeting";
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
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// 운동 종목 이름
const SPORT_NAMES: Record<string, string> = {
  RUNNING: "러닝",
  BADMINTON: "배드민턴",
  BASKETBALL: "농구",
  SOCCER: "축구",
  CYCLING: "사이클",
  HIKING: "등산",
  FITNESS: "헬스",
  TENNIS: "테니스",
  OTHER: "기타",
};

// 지역 이름
// 모집 상태
const STATUS_NAMES: Record<PostStatus, string> = {
  OPEN: "모집 중",
  CLOSED: "모집 마감",
  CANCELLED: "모집 취소",
  ENDED: "종료",
};

// 운동 수준
const LEVEL_NAMES: Record<Level, string> = {
  ENTRY: "입문",
  BEGINNER: "초급",
  INTERMEDIATE: "중급",
  ADVANCED: "고급",
};

// 날짜 표시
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

// 운동 시간 표시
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

// 참가 가능 실력 표시
function formatLevel(post: PostDetail) {
  const { levelMin, levelMax } = post.conditions;

  if (levelMin && levelMax) {
    if (levelMin === levelMax) {
      return LEVEL_NAMES[levelMin];
    }

    return `${LEVEL_NAMES[levelMin]}~${LEVEL_NAMES[levelMax]}`;
  }

  if (levelMin) {
    return `${LEVEL_NAMES[levelMin]} 이상`;
  }

  if (levelMax) {
    return `${LEVEL_NAMES[levelMax]} 이하`;
  }

  return "실력 무관";
}

export default function MeetingDetailScreen() {
  const clock = useClock();
  const { labelOf } = useRegions();
  const cache = useQueryClient();
  const router = useRouter();

  const params = useLocalSearchParams<{
    postId?: string;
  }>();

  const postId = Number(params.postId);

  // 모임 정보
  const [meeting, setMeeting] = useState<PostDetail | null>(null);

  const role = usePostRole(meeting?.club?.clubId);

  // 로딩 및 오류
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const revision = useRef(0);
  const reload = () => {
    revision.current += 1;
    setReloadKey(revision.current);
  };

  // 참가 신청
  const [joinModalVisible, setJoinModalVisible] = useState(false);
  const [joinSubmitting, setJoinSubmitting] = useState(false);

  const joinSubmittingRef = useRef(false);

  // 모집 취소 및 삭제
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
            throw new Error("올바르지 않은 모임 정보입니다.");
          }

          const data = await getMeetingDetail(postId);

          if (isCurrent()) {
            setMeeting(data);
          }
        } catch (error) {
          if (isCurrent()) {
            setError(
              !Number.isSafeInteger(postId) || postId <= 0
                ? "올바르지 않은 모임 정보입니다."
                : toApiError(error).message,
            );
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

        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color="#141619" />
          </Pressable>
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

        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color="#141619" />
          </Pressable>
        </View>

        <View style={styles.centerContainer}>
          <Ionicons name="alert-circle-outline" size={42} color="#CCCCCC" />

          <Text style={styles.errorTitle}>모임 정보를 불러오지 못했어요.</Text>

          <Text style={styles.loadingText}>
            {error || "모임을 찾을 수 없습니다."}
          </Text>

          <Pressable style={styles.retryButton} onPress={() => reload()}>
            <Text style={styles.joinButtonText}>다시 시도하기</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // API 응답 데이터
  const title = meeting.title;

  const date = formatDate(meeting.startAt);

  const time = `${formatTime(meeting.startAt)} - ${formatTime(meeting.endAt)}`;

  // 서버 지역 이름에 시·도가 붙어 있다 (예: 광주 북구, 서울 강남구)
  const location = `${labelOf(meeting.region)} ${meeting.place}`.trim();

  const sport =
    meeting.sport === "OTHER"
      ? meeting.sportOther || "기타"
      : (SPORT_NAMES[meeting.sport] ?? meeting.sport);

  const participants = `${meeting.confirmedCount}/${meeting.capacity}명`;

  const remaining = Math.max(0, meeting.capacity - meeting.confirmedCount);

  const memberCount = Math.max(0, meeting.confirmedCount - 1);

  const status = STATUS_NAMES[meeting.status];

  const level = formatLevel(meeting);

  // 사용자 상태
  const isAuthor = meeting.myParticipation === "AUTHOR";

  const manager = canManagePost(meeting, isAuthor, role);
  const isJoined = meeting.myParticipation === "CONFIRMED";

  const hasStarted = new Date(meeting.startAt).getTime() <= clock;

  const canEdit =
    manager && (meeting.status === "OPEN" || meeting.status === "CLOSED");
  const canManage = canEdit && !hasStarted;

  // 모임장 외 참가자가 없다면 삭제
  const isDelete = meeting.confirmedCount <= 1;

  const actionLabel = isDelete ? "모집글 삭제하기" : "모집 취소하기";

  // 참가 가능 여부
  const canJoin =
    !isAuthor &&
    !isJoined &&
    meeting.joinable.available &&
    !hasStarted &&
    meeting.status === "OPEN";

  // 참가 버튼 문구
  const joinButtonLabel = isJoined
    ? "참가 완료"
    : meeting.status === "CLOSED"
      ? "모집 마감"
      : meeting.status === "CANCELLED"
        ? "모집 취소"
        : meeting.status === "ENDED" || hasStarted
          ? "종료된 모임"
          : meeting.joinable.reason === "FULL"
            ? "모집 인원 마감"
            : "참가할 수 없는 모임";

  // 모집 취소 모달 닫기
  const closeModal = () => {
    if (!submittingRef.current) {
      setCancelModalVisible(false);
    }
  };

  // 참가 신청 모달 닫기
  const closeJoinModal = () => {
    if (!joinSubmittingRef.current) {
      setJoinModalVisible(false);
    }
  };

  // 참가자 현황 화면 이동
  const handleParticipants = () => {
    router.push({
      pathname: "/meetings/manage/participants",
      params: {
        postId: String(meeting.postId),
        title,
        participants,
      },
    });
  };

  // 참가 신청 API
  const handleJoinMeeting = async () => {
    if (
      !meeting.joinable.available ||
      joinSubmittingRef.current ||
      isJoined ||
      isAuthor ||
      meeting.status !== "OPEN" ||
      hasStarted
    ) {
      return;
    }

    joinSubmittingRef.current = true;
    setJoinSubmitting(true);

    try {
      const result = await joinMeeting(meeting.postId);
      void cache.invalidateQueries({ queryKey: ["posts"] });
      void cache.invalidateQueries({ queryKey: ["post", String(postId)] });

      setJoinModalVisible(false);

      // 참가 완료 화면 이동
      router.replace({
        pathname: "/meetings/[id]",
        params: { id: String(result.post.postId), joined: "yes" },
      });
    } catch (error) {
      const apiError = toApiError(error);

      showAlert("참가 신청에 실패했어요.", apiError.message);

      setJoinModalVisible(false);

      // 서버 상태 다시 조회
      reload();
    } finally {
      joinSubmittingRef.current = false;
      setJoinSubmitting(false);
    }
  };

  // 모집 취소 또는 삭제 API
  const handleCancelRecruitment = async () => {
    if (!canManage || submittingRef.current) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);

    try {
      if (isDelete) {
        await deleteMeeting(meeting.postId);
        void cache.invalidateQueries({ queryKey: ["posts"] });
        void cache.invalidateQueries({ queryKey: ["post", String(postId)] });

        setCancelModalVisible(false);

        router.replace("/meetings/manage");
      } else {
        const result = await cancelMeeting(meeting.postId);
        void cache.invalidateQueries({ queryKey: ["posts"] });
        void cache.invalidateQueries({ queryKey: ["post", String(postId)] });

        setCancelModalVisible(false);

        router.replace({
          pathname: "/meetings/manage/cancel-complete",
          params: {
            postId: String(result.postId),
            title: result.title,
          },
        });
      }
    } catch (error) {
      const apiError = toApiError(error);

      showAlert("처리하지 못했어요.", apiError.message);

      setCancelModalVisible(false);

      reload();
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* 헤더 */}
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#141619" />
        </Pressable>

        <Text style={styles.headerTitle}>내 모임 상세</Text>

        <Text style={styles.subtitle}>참여 전에 일정과 준비물을 확인해요.</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 모임 대표 카드 */}
        <View style={styles.meetingBanner}>
          <View style={styles.bannerInfo}>
            <PostInfo post={meeting} detail />
            <Text style={styles.meetingTitle}>{title}</Text>

            <Text style={styles.meetingSubtitle}>
              {sport} · {level} · {status}
            </Text>
          </View>

          <Image
            source={require("../../../../assets/images/meeting-character.png")}
            style={styles.characterImage}
            resizeMode="contain"
          />
        </View>

        {/* 모임 기본 정보 */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>운동 일정</Text>

            <Text style={styles.infoValue}>{date}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>운동 시간</Text>

            <Text style={styles.infoValue}>{time}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>모임 장소</Text>

            <Text style={styles.infoValue}>{location}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>참가 인원</Text>

            <Text style={styles.infoValue}>
              {participants}
              {meeting.status === "OPEN" && !hasStarted
                ? ` · 남은 ${remaining}자리`
                : ""}
            </Text>
          </View>
        </View>

        {/* 모임 소개 */}
        <View style={styles.descriptionSection}>
          <Text style={styles.sectionTitle}>모임 소개</Text>

          <Text style={styles.description}>
            {meeting.description || "등록된 모임 소개가 없어요."}
          </Text>
        </View>

        <PromotionActions post={meeting} manager={manager} role={role} />
        {/* 참가자 현황 */}
        <Pressable
          style={styles.participantsButton}
          onPress={handleParticipants}
        >
          <View>
            <Text style={styles.participantsTitle}>함께할 멤버</Text>

            <Text style={styles.participantsDescription}>
              현재 {meeting.confirmedCount}명이 함께해요.
            </Text>
          </View>

          <Ionicons name="chevron-forward" size={18} color="#999999" />
        </Pressable>
        {!!meeting.club && meeting.status !== "CANCELLED" && (manager || isAuthor || isJoined) && (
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
      </ScrollView>

      {/* 하단 액션 버튼 */}
      {/* 모임 수정 버튼 */}
      {canEdit && (
        <View style={styles.footer}>
          <Pressable
            style={styles.editButton}
            onPress={() =>
              router.push({
                pathname: "/meetings/manage/edit",
                params: {
                  postId: String(meeting.postId),
                },
              })
            }
          >
            <Text style={styles.editButtonText}>모임 정보 수정</Text>
          </Pressable>
        </View>
      )}
      {(canManage || (!manager && !isAuthor)) && (
        <View style={styles.footer}>
          {canManage ? (
            // 모임장: 모집 취소 또는 삭제
            <Pressable
              style={styles.joinButton}
              onPress={() => setCancelModalVisible(true)}
            >
              <Text style={styles.joinButtonText}>{actionLabel}</Text>
            </Pressable>
          ) : isJoined ? (
            // 이미 참가한 사용자
            <Pressable
              style={[styles.joinButton, styles.disabledButton]}
              disabled
            >
              <Text style={styles.disabledButtonText}>참가 완료</Text>
            </Pressable>
          ) : canJoin ? (
            // 참가 가능한 사용자
            <Pressable
              style={styles.joinButton}
              onPress={() => setJoinModalVisible(true)}
            >
              <Text style={styles.joinButtonText}>참가 신청하기</Text>
            </Pressable>
          ) : (
            // 참가할 수 없는 사용자
            <Pressable
              style={[styles.joinButton, styles.disabledButton]}
              disabled
            >
              <Text style={styles.disabledButtonText}>{joinButtonLabel}</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* 참가 신청 확인 바텀시트 */}
      <Modal
        visible={joinModalVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={closeJoinModal}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackground}
            onPress={closeJoinModal}
            disabled={joinSubmitting}
          />

          <View style={styles.bottomSheet}>
            <View style={styles.sheetHandle} />

            <Text style={styles.sheetTitle}>이 모임에 참가할까요?</Text>

            <Text style={styles.sheetDescription}>
              신청하면 선착순으로 바로 참가가 확정돼요.
            </Text>

            {/* 모임 정보 */}
            <View style={styles.cancelSummary}>
              <Text style={styles.summaryTitle} numberOfLines={1}>
                {title}
              </Text>

              <Text style={styles.summaryDescription}>
                {date} · {time}
              </Text>

              <Text style={styles.summaryDescription}>{location}</Text>
            </View>

            {/* 참가 신청 버튼 */}
            <Pressable
              style={[
                styles.confirmCancelButton,
                joinSubmitting && styles.disabledButton,
              ]}
              onPress={handleJoinMeeting}
              disabled={joinSubmitting}
            >
              {joinSubmitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.confirmCancelText}>참가 신청하기</Text>
              )}
            </Pressable>

            {/* 돌아가기 */}
            <Pressable
              style={styles.continueButton}
              onPress={closeJoinModal}
              disabled={joinSubmitting}
            >
              <Text style={styles.continueText}>아니요, 돌아갈게요</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* 모집 취소 및 삭제 확인 바텀시트 */}
      <Modal
        visible={cancelModalVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackground}
            onPress={closeModal}
            disabled={submitting}
          />

          <View style={styles.bottomSheet}>
            <View style={styles.sheetHandle} />

            <Text style={styles.sheetTitle}>
              {isDelete ? "모집글을 삭제할까요?" : "모집을 취소할까요?"}
            </Text>

            <Text style={styles.sheetDescription}>
              {isDelete
                ? "삭제된 모집글은 다시 확인할 수 없어요."
                : `참가 확정된 ${memberCount}명에게 취소 안내가 전달돼요.\n취소된 모임에는 새 참가자가 들어올 수 없어요.`}
            </Text>

            {/* 모임 정보 */}
            <View style={styles.cancelSummary}>
              <Text style={styles.summaryTitle} numberOfLines={1}>
                {title}
              </Text>

              <Text style={styles.summaryDescription}>
                현재 확정 {participants}
              </Text>
            </View>

            {/* 확정 버튼 */}
            <Pressable
              style={[
                styles.confirmCancelButton,
                submitting && styles.disabledButton,
              ]}
              onPress={handleCancelRecruitment}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.confirmCancelText}>{actionLabel}</Text>
              )}
            </Pressable>

            {/* 계속 모집하기 */}
            <Pressable
              style={styles.continueButton}
              onPress={closeModal}
              disabled={submitting}
            >
              <Text style={styles.continueText}>계속 모집하기</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// 스타일
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  header: {
    paddingHorizontal: 21,
    paddingTop: 8,
  },

  backButton: {
    width: 32,
    height: 32,
    justifyContent: "center",
    marginBottom: 10,
  },

  headerTitle: {
    fontSize: 21,
    fontWeight: "700",
    color: "#141619",
  },

  subtitle: {
    fontSize: 12,
    color: "#999999",
    marginTop: 10,
  },

  scrollContent: {
    paddingHorizontal: 21,
    paddingTop: 36,
    paddingBottom: 20,
  },

  meetingBanner: {
    minHeight: 74,
    backgroundColor: "#FFF0ED",
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },

  bannerInfo: {
    flex: 1,
  },

  meetingTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#141619",
  },

  meetingSubtitle: {
    fontSize: 11,
    color: "#444444",
    marginTop: 7,
  },

  characterImage: {
    width: 80,
    height: 80,
  },

  infoCard: {
    backgroundColor: "#F3F4F5",
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 21,
    minHeight: 150,
    justifyContent: "space-between",
    marginBottom: 25,
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginVertical: 5,
    gap: 10,
  },

  infoLabel: {
    fontSize: 12,
    color: "#999999",
  },

  infoValue: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    color: "#141619",
    textAlign: "right",
  },

  descriptionSection: {
    marginBottom: 43,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#141619",
    marginBottom: 15,
  },

  description: {
    fontSize: 12,
    lineHeight: 19,
    color: "#333333",
  },

  participantsButton: {
    minHeight: 65,
    backgroundColor: "#F3F4F5",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  participantsTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#141619",
  },

  participantsDescription: {
    fontSize: 11,
    color: "#999999",
    marginTop: 6,
  },

  footer: {
    paddingHorizontal: 21,
    paddingTop: 12,
    paddingBottom: 24,
    backgroundColor: "#FFFFFF",
  },

  joinButton: {
    height: 48,
    borderRadius: 15,
    backgroundColor: "#111111",
    alignItems: "center",
    justifyContent: "center",
  },

  joinButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  disabledButton: {
    backgroundColor: "#EEEEEE",
  },

  disabledButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#777777",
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
    paddingHorizontal: 20,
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
    minHeight: 58,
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
    marginTop: 6,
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
  editButton: {
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#DDDDDD",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },

  editButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#141619",
  },
});
