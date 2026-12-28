import { closedLabel } from "@/utils/post";
import { openGoogleMaps } from "@/utils/maps";
import { Ionicons } from "@expo/vector-icons";
import { InfoBox } from "@/components/InfoBox";
import { PostInfo } from "@/components/PostOptions";
import { PromotionActions } from "@/components/promotion/Actions";
import { canManagePost } from "@/utils/postOptions";
import { usePostRole } from "@/api/postClubs";
import { Image } from "expo-image";
import { toApiError } from "@/api/client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getMyProfile } from "@/api/profile";
import { useSession } from "@/stores/session";
import { usePost } from "@/api/usePosts";
import { useRefetchOnFocus } from "@/hooks/usePosts";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { joinMeeting } from "@/api/meetings";
import { MoreButton, MoreSheet } from "@/components/MoreSheet";
import { showAlert } from "@/utils/dialog";

import CalendarIcon from "../../../image/calendar.svg";
import ClockIcon from "../../../image/clock.svg";
import MatePurple from "../../../image/mate purple.svg";
import MateYellow from "../../../image/mate Yellow.svg";
import PinIcon from "../../../image/pin.svg";
import RepresentCommon from "../../../image/representCommon.svg";
import UsersIcon from "../../../image/users.svg";

// 응답을 받지 못해 참가가 됐는지 알 수 없는 경우. 참가 상태 확인 화면으로 보낸다.
const JOIN_UNKNOWN = new Set(["NETWORK", "SERVER", "JOIN_UNKNOWN"]);
// 그사이 마감되거나 정원이 찬 경우. 모집 마감 안내를 보여준다 (피그마 30).
const JOIN_CLOSED = new Set([
  "POST_NOT_OPEN",
  "DEADLINE_PASSED",
  "CAPACITY_FULL",
]);

const COLORS = {
  black: "#111111",
  white: "#FFFFFF",
  orange: "#F37448",
  peach: "#FFF7F3",
  gray: "#F5F6F8",
  text: "#555B66",
  subText: "#969DA8",
  border: "#EAECEF",
};

export default function MeetingDetail() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const { id, joined: fromJoin } = useLocalSearchParams<{
    id: string;
    joined?: string;
  }>();

  const [joinSheetVisible, setJoinSheetVisible] = useState(false);
  const [moreVisible, setMoreVisible] = useState(false);
  const [joining, setJoining] = useState(false);
  const lock = useRef(false);
  const cache = useQueryClient();
  const [confirmed, setConfirmed] = useState(false);
  const [chatRoomId, setChatRoomId] = useState<number | null>(null);
  // 마감 안내를 띄운 모집글 번호. 같은 화면에서 다른 모임으로 바뀌면 안내가 남지 않게 번호로 비교한다.
  const [closedNoticeId, setClosedNoticeId] = useState<string | null>(null);

  const { meeting, query } = usePost(id);
  // 참가 결과를 모른 채 상태 확인 화면에 다녀오면, 서버에 저장된 참가 상태로 다시 보여준다.
  useRefetchOnFocus(query.refetch);
  const loggedIn = useSession((s) => s.isLoggedIn);
  const generation = useSession((s) => s.generation);
  const profile = useQuery({
    queryKey: ["me", generation],
    queryFn: getMyProfile,
    enabled: loggedIn,
    retry: false,
  });

  const role = usePostRole(query.data?.club?.clubId);
  if (!meeting) {
    return (
      <View style={styles.notFound}>
        <Text style={styles.notFoundText}>
          {query.isFetching
            ? "모임을 불러오는 중이에요."
            : "모임 정보를 찾을 수 없어요."}
        </Text>

        <Pressable onPress={() => router.back()}>
          <Text style={styles.backText}>뒤로 가기</Text>
        </Pressable>
      </View>
    );
  }

  const userId = profile.data?.userId;
  const authorId = query.data?.author.userId;
  const isAuthor =
    loggedIn &&
    (userId != null && authorId != null
      ? userId === authorId
      : meeting.myParticipation === "AUTHOR");
  const manager =
    query.data && loggedIn && canManagePost(query.data, isAuthor, role);
  const participating =
    loggedIn && !isAuthor && meeting.myParticipation === "CONFIRMED";
  const joined = confirmed || (fromJoin === "yes" && participating);
  const member = isAuthor || participating;
  const isClosed = meeting.status !== "OPEN";

  const reason = query.data?.joinable?.reason;
  const restricted =
    loggedIn &&
    !member &&
    !query.data?.joinable?.available &&
    (reason === "CLUB_MEMBERS_ONLY"
      ? "클럽 멤버와 연합 클럽 멤버만 참가할 수 있어요."
      : reason === "CLUB_KICKED"
        ? "이 클럽 모임에는 참가할 수 없어요."
        : reason === "CONDITION_NOT_MET" &&
            (query.data?.conditions.attendanceRateMin ||
              query.data?.conditions.levelBasis === "OWN_LEVEL")
          ? "참가 조건을 충족하지 못했어요."
          : null);
  // 신고하기
  const handleReport = () => {
    router.push({
      pathname: "/report",
      params: {
        meetingId: meeting.id,
        hostName: meeting.host,
      },
    } as any);
  };

  // 참가 확인 모달 열기
  const handleJoin = () => {
    if (joining || joined) return;
    if (isAuthor && manager) {
      router.push({
        pathname: "/meetings/manage/detail",
        params: { postId: id },
      });
      return;
    }
    if (!loggedIn || meeting.myParticipation === null) {
      router.push({
        pathname: "/login",
        params: { returnTo: "/meetings/" + id },
      });
      return;
    }
    if (participating) {
      router.push({
        pathname: "/meetings/manage/my-detail",
        params: { postId: id },
      });
      return;
    }

    if (!isClosed) setJoinSheetVisible(true);
  };

  // 실제 참가 신청 API 호출
  const handleConfirmJoin = async () => {
    if (restricted || lock.current || joined || isClosed || member || !loggedIn)
      return;
    lock.current = true;

    try {
      setJoining(true);

      const result = await joinMeeting(Number(id));

      // 서버에서 반환한 채팅방 ID 저장
      setChatRoomId(result.chatRoomId);

      setJoinSheetVisible(false);
      setConfirmed(true);
      void cache.invalidateQueries({ queryKey: ["posts"] });
      void query.refetch();
    } catch (error) {
      setJoinSheetVisible(false);
      const apiError = toApiError(error);
      if (JOIN_UNKNOWN.has(apiError.code)) {
        // 서버에는 저장됐을 수 있으니 다시 신청하기 전에 내 모임에서 확인하게 한다.
        void cache.invalidateQueries({ queryKey: ["posts"] });
        router.push("/meetings/manage/participation-check");
      } else if (JOIN_CLOSED.has(apiError.code)) {
        void cache.invalidateQueries({ queryKey: ["posts"] });
        void query.refetch();
        setClosedNoticeId(id);
      } else {
        showAlert("참가 신청 실패", apiError.message);
      }
    } finally {
      lock.current = false;
      setJoining(false);
    }
  };

  // =================================
  // 참가 확정 화면
  // =================================

  const room = chatRoomId ?? meeting.chatRoomId;
  if (joined) {
    return (
      <View
        style={[
          styles.successScreen,
          {
            paddingTop: insets.top + 24,
            paddingBottom: Math.max(insets.bottom, 16),
          },
        ]}
      >
        <StatusBar barStyle="dark-content" />

        <View style={styles.successContent}>
          {/* 마스코트 이미지 */}
          <View style={styles.successImageArea}>
            <MateYellow width={158} height={158} />
          </View>

          <Text style={styles.successTitle}>참가가 확정되었어요!</Text>

          <Text style={styles.successDescription}>
            {room
              ? "이제 함께 운동할 메이트와 이야기해 보세요."
              : "내 모임에서 참가 내역을 확인할 수 있어요."}
          </Text>

          {/* 모임 정보 */}
          <View style={styles.successMeeting}>
            <Text style={styles.successMeetingTitle}>{meeting.title}</Text>

            <Text style={styles.successMeetingInfo}>
              {meeting.date} · {meeting.time}
            </Text>

            <Text style={styles.successMeetingInfo}>{meeting.location}</Text>
          </View>
        </View>

        {/* 하단 버튼 */}
        <View style={styles.successActions}>
          <Pressable
            style={styles.successButton}
            onPress={() => {
              if (room && Number.isSafeInteger(room) && room > 0)
                router.push(`/chats/${room}` as any);
              else router.replace("/meetings/manage");
            }}
          >
            <Text style={styles.successButtonText}>
              {room ? "채팅방으로 이동" : "내 모임 보기"}
            </Text>
          </Pressable>

          <Pressable
            style={styles.successHomeButton}
            onPress={() => router.replace("/home" as any)}
          >
            <Text style={styles.successHomeText}>다른 모임 더 보기</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // =================================
  // 모집 마감 안내 (신청하는 사이 마감됐을 때)
  // =================================

  if (closedNoticeId === id) {
    return (
      <View
        style={[
          styles.successScreen,
          {
            paddingTop: insets.top + 24,
            paddingBottom: Math.max(insets.bottom, 16),
          },
        ]}
      >
        <StatusBar barStyle="dark-content" />

        <View style={styles.successContent}>
          <View style={styles.successImageArea}>
            <MatePurple width={158} height={158} />
          </View>

          <Text style={styles.successTitle}>아쉽지만 모집이 마감되었어요.</Text>

          <Text style={styles.successDescription}>
            다른 모임을 찾아 함께 운동해 봐요.
          </Text>

          <View style={styles.successMeeting}>
            <Text style={styles.successMeetingTitle}>{meeting.title}</Text>

            <Text style={styles.successMeetingInfo}>
              모집 완료 · {meeting.members}
            </Text>
          </View>
        </View>

        <View style={styles.successActions}>
          <Pressable
            style={styles.successButton}
            onPress={() => router.replace("/explore")}
          >
            <Text style={styles.successButtonText}>다른 모임 찾아보기</Text>
          </Pressable>

          <Pressable
            style={styles.successHomeButton}
            onPress={() => setClosedNoticeId(null)}
          >
            <Text style={styles.successHomeText}>모임 정보로 돌아가기</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // =================================
  // 기존 모임 상세 화면
  // =================================

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />

      {/* 상단 헤더 */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable style={styles.topButton} onPress={() => router.back()}>
          <Text style={styles.backIcon}>‹</Text>
        </Pressable>

        <Text style={styles.topTitle}>모임 정보</Text>

        <View style={styles.topButton}>
          <MoreButton onPress={() => setMoreVisible(true)} />
        </View>
      </View>

      <ScrollView
        style={styles.scrollArea}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 대표 이미지 */}
        <View style={styles.coverImage}>
          <RepresentCommon
            width="100%"
            height="100%"
            preserveAspectRatio="xMidYMid slice"
          />
        </View>

        {/* 모집 상태 및 카테고리 */}
        <View style={styles.badgeRow}>
          <View
            style={[styles.statusBadge, isClosed && styles.closedStatusBadge]}
          >
            <Text style={styles.statusText}>
              {closedLabel(meeting.status) ?? "모집 중"}
            </Text>
          </View>

          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{meeting.category}</Text>
          </View>
        </View>

        {/* 제목 및 소개 */}
        <PostInfo post={query.data} detail />
        {loggedIn && query.data && role === "STAFF" && !manager && (
          <PromotionActions post={query.data} manager={false} role={role} />
        )}
        {manager && !isAuthor && (
          <Pressable
            style={styles.joinButton}
            onPress={() =>
              router.push({
                pathname: "/meetings/manage/detail",
                params: { postId: id },
              })
            }
          >
            <Text style={styles.joinButtonText}>클럽 모집글 관리</Text>
          </Pressable>
        )}
        {restricted && <Text style={styles.description}>{restricted}</Text>}
        <Text style={styles.meetingTitle}>{meeting.title}</Text>

        <Text style={styles.description}>{meeting.description}</Text>
        {meeting.imageUrls.map((uri) => (
          <Image
            key={uri}
            source={{ uri }}
            style={{
              width: "100%",
              height: 200,
              borderRadius: 14,
              marginVertical: 8,
            }}
          />
        ))}

        <View style={styles.divider} />

        {/* 작성자 */}
        <Pressable
          style={styles.hostRow}
          disabled={authorId == null}
          onPress={() => router.push(`/users/${authorId}`)}
        >
          <View style={styles.hostAvatar}>
            <Text style={styles.hostAvatarText}>{meeting.host.charAt(0)}</Text>
          </View>

          <View style={styles.hostInfo}>
            <Text style={styles.hostName}>{meeting.host}</Text>

            <Text style={styles.hostSubText}>호스트</Text>
          </View>

          <Text style={styles.hostArrow}>›</Text>
        </Pressable>

        <View style={styles.divider} />

        {/* 모임 상세 정보 */}
        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <CalendarIcon width={20} height={20} />
          </View>

          <Text style={styles.infoLabel}>날짜</Text>

          <Text style={styles.infoValue}>{meeting.date}</Text>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <ClockIcon width={20} height={20} />
          </View>

          <Text style={styles.infoLabel}>시간</Text>

          <Text style={styles.infoValue}>{meeting.time}</Text>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <PinIcon width={20} height={20} />
          </View>

          <Text style={styles.infoLabel}>장소</Text>

          <Text style={styles.infoValue}>{meeting.location}</Text>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <UsersIcon width={20} height={20} />
          </View>

          <Text style={styles.infoLabel}>인원</Text>

          <View style={styles.memberValue}>
            <Text style={styles.infoValue}>{meeting.members}</Text>

            {!isClosed && (
              <Text style={styles.remainingText}>· {meeting.remaining}</Text>
            )}
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <Ionicons name="barbell-outline" size={20} color="#555B66" />
          </View>

          <Text style={styles.infoLabel}>참가 조건</Text>

          <Text style={styles.infoValue}>{meeting.conditions}</Text>
        </View>

        {/* 지도 확인 */}
        <Pressable
          style={styles.mapButton}
          onPress={() => openGoogleMaps(meeting.location)}
        >
          <Text style={styles.mapPin}>📍</Text>

          <Text style={styles.mapText}>모임 장소를 지도로 확인하기</Text>

          <Text style={styles.mapArrow}>↗</Text>
        </Pressable>

        <View style={{ height: 18 }} />
      </ScrollView>

      {/* 하단 참여 버튼 */}
      <View
        style={[
          styles.bottomArea,
          {
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
      >
        {query.data?.viaAlliance && !member && !isClosed && !restricted && (
          <InfoBox
            title="연합 클럽 멤버라서 참가할 수 있어요"
            body="내 클럽과 연합한 클럽의 모임이에요."
          />
        )}
        <Pressable
          style={[styles.joinButton, isClosed && styles.closedButton]}
          onPress={handleJoin}
          disabled={
            !!restricted ||
            (isAuthor && !manager) ||
            (loggedIn && profile.isPending) ||
            (isClosed && !member) ||
            joined
          }
        >
          <Text style={styles.joinButtonText}>
            {restricted
              ? "참가 불가"
              : isAuthor
                ? manager
                  ? "내 모임 관리"
                  : "내 모집글"
                : participating
                  ? "참가 내역 보기"
                  : isClosed
                    ? "모집이 마감되었어요"
                    : "참가하기"}
          </Text>
        </Pressable>
      </View>

      {/* 더보기: 모임 신고, 작성자 차단 (내 모임이거나 비회원이면 차단은 빠진다) */}
      <MoreSheet
        visible={moreVisible}
        onClose={() => setMoreVisible(false)}
        onReport={handleReport}
        target={
          loggedIn && !isAuthor && authorId != null
            ? { userId: authorId, nickname: meeting.host, role: "모임장" }
            : null
        }
      />

      {/* 참가 신청 하단 모달 */}
      <Modal
        visible={joinSheetVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => {
          if (!joining) {
            setJoinSheetVisible(false);
          }
        }}
      >
        <View style={styles.modalOverlay}>
          {/* 배경 클릭 시 닫기 */}
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              if (!joining) {
                setJoinSheetVisible(false);
              }
            }}
          />

          {/* 하단에서 올라오는 확인창 */}
          <View
            style={[
              styles.joinSheet,
              {
                paddingBottom: Math.max(insets.bottom, 24),
              },
            ]}
          >
            <View style={styles.sheetHandle} />

            <Text style={styles.sheetTitle}>이 모임에 참가할까요?</Text>

            <Text style={styles.sheetDescription}>
              신청하면 선착순으로 바로 참가가 확정돼요.
            </Text>

            {/* 모임 정보 */}
            <View style={styles.sheetMeeting}>
              <Text style={styles.sheetMeetingTitle}>{meeting.title}</Text>

              <Text style={styles.sheetMeetingInfo}>
                {meeting.date} · {meeting.time} · {meeting.location}
              </Text>
            </View>

            <Text style={styles.sheetNotice}>
              연결 문제로 참가 결과를 확인할 수 없다면 내 참가 모임에서 결과를
              확인해 주세요.
            </Text>

            {/* 참가 신청 */}
            <Pressable
              style={[
                styles.sheetConfirmButton,
                joining && styles.disabledButton,
              ]}
              onPress={handleConfirmJoin}
              disabled={joining}
            >
              {joining ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.sheetConfirmText}>참가 신청하기</Text>
              )}
            </Pressable>

            {/* 취소 */}
            <Pressable
              style={styles.sheetCancelButton}
              onPress={() => setJoinSheetVisible(false)}
              disabled={joining}
            >
              <Text style={styles.sheetCancelText}>아니요, 돌아갈래요</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// =================================
// 스타일
// =================================

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.white,
  },

  topBar: {
    height: 76,
    paddingHorizontal: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  topButton: {
    width: 35,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },

  backIcon: {
    fontSize: 34,
    lineHeight: 38,
    color: COLORS.black,
  },

  topTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: COLORS.black,
  },

  moreIcon: {
    fontSize: 19,
    fontWeight: "800",
    letterSpacing: 1,
    color: COLORS.black,
  },

  scrollArea: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 28,
    paddingBottom: 16,
  },

  coverImage: {
    width: "100%",
    height: 185,
    borderRadius: 17,
    overflow: "hidden",
    backgroundColor: COLORS.gray,
  },

  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 15,
  },

  statusBadge: {
    minWidth: 83,
    height: 34,
    borderRadius: 20,
    backgroundColor: COLORS.black,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 15,
  },

  closedStatusBadge: {
    backgroundColor: "#7E7E7E",
  },

  statusText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.white,
  },

  categoryBadge: {
    minWidth: 76,
    height: 34,
    borderRadius: 20,
    backgroundColor: COLORS.peach,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 15,
  },

  categoryText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.orange,
  },

  meetingTitle: {
    fontSize: 23,
    fontWeight: "800",
    letterSpacing: -0.6,
    color: COLORS.black,
    marginTop: 19,
  },

  description: {
    fontSize: 13,
    color: COLORS.subText,
    marginTop: 8,
    marginBottom: 20,
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  hostRow: {
    minHeight: 74,
    flexDirection: "row",
    alignItems: "center",
  },

  hostAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFDCCF",
    alignItems: "center",
    justifyContent: "center",
  },

  hostAvatarText: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.orange,
  },

  hostInfo: {
    flex: 1,
    marginLeft: 13,
  },

  hostName: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.black,
  },

  hostSubText: {
    fontSize: 12,
    color: COLORS.subText,
    marginTop: 6,
  },

  hostArrow: {
    fontSize: 26,
    color: COLORS.subText,
  },

  infoRow: {
    minHeight: 47,
    flexDirection: "row",
    alignItems: "center",
  },

  infoIcon: {
    width: 30,
    alignItems: "flex-start",
    justifyContent: "center",
  },

  infoLabel: {
    flex: 1,
    fontSize: 13,
    color: COLORS.subText,
    marginLeft: 8,
  },

  infoValue: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.black,
  },

  memberValue: {
    flexDirection: "row",
    alignItems: "center",
  },

  remainingText: {
    fontSize: 12,
    color: COLORS.text,
    marginLeft: 7,
  },

  mapButton: {
    height: 54,
    borderRadius: 15,
    backgroundColor: COLORS.gray,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginTop: 12,
  },

  mapPin: {
    fontSize: 15,
  },

  mapText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.text,
    marginLeft: 8,
  },

  mapArrow: {
    fontSize: 20,
    color: COLORS.subText,
  },

  bottomArea: {
    paddingHorizontal: 28,
    paddingTop: 10,
    gap: 10,
    backgroundColor: COLORS.white,
  },

  joinButton: {
    height: 56,
    borderRadius: 17,
    backgroundColor: COLORS.black,
    alignItems: "center",
    justifyContent: "center",
  },

  closedButton: {
    backgroundColor: "#7E7E7E",
  },

  joinButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.white,
  },

  notFound: {
    flex: 1,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
    gap: 15,
  },

  notFoundText: {
    fontSize: 15,
    color: COLORS.text,
  },

  backText: {
    color: COLORS.orange,
    fontWeight: "700",
  },

  // =================================
  // 참가 신청 하단 모달
  // =================================

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.28)",
    justifyContent: "flex-end",
  },

  joinSheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 28,
    paddingTop: 12,
  },

  sheetHandle: {
    width: 44,
    height: 5,
    borderRadius: 5,
    backgroundColor: "#DDDDDD",
    alignSelf: "center",
    marginBottom: 38,
  },

  sheetTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: COLORS.black,
  },

  sheetDescription: {
    fontSize: 13,
    color: "#999999",
    marginTop: 12,
  },

  sheetMeeting: {
    backgroundColor: COLORS.gray,
    borderRadius: 16,
    padding: 17,
    marginTop: 48,
  },

  sheetMeetingTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.black,
  },

  sheetMeetingInfo: {
    fontSize: 12,
    color: COLORS.subText,
    marginTop: 12,
  },

  sheetNotice: {
    fontSize: 11,
    color: "#999999",
    textAlign: "center",
    marginTop: 18,
    marginBottom: 20,
  },

  sheetConfirmButton: {
    height: 54,
    borderRadius: 15,
    backgroundColor: COLORS.black,
    alignItems: "center",
    justifyContent: "center",
  },

  sheetConfirmText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.white,
  },

  sheetCancelButton: {
    height: 55,
    alignItems: "center",
    justifyContent: "center",
  },

  sheetCancelText: {
    fontSize: 13,
    color: "#777777",
  },

  disabledButton: {
    opacity: 0.6,
  },

  // =================================
  // 참가 확정 화면
  // =================================

  successScreen: {
    flex: 1,
    backgroundColor: COLORS.white,
    paddingHorizontal: 24,
    justifyContent: "space-between",
  },

  successContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  successImageArea: {
    width: 190,
    height: 190,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },

  successTitle: {
    fontSize: 23,
    fontWeight: "800",
    color: COLORS.black,
    textAlign: "center",
  },

  successDescription: {
    fontSize: 13,
    color: "#999999",
    marginTop: 20,
    marginBottom: 68,
    textAlign: "center",
  },

  successMeeting: {
    width: "100%",
    padding: 18,
    backgroundColor: COLORS.gray,
    borderRadius: 16,
  },

  successMeetingTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.black,
  },

  successMeetingInfo: {
    fontSize: 12,
    color: COLORS.subText,
    marginTop: 12,
  },

  successActions: {
    width: "100%",
    gap: 10,
  },

  successButton: {
    width: "100%",
    height: 54,
    borderRadius: 15,
    backgroundColor: COLORS.black,
    alignItems: "center",
    justifyContent: "center",
  },

  successButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "700",
  },

  successHomeButton: {
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },

  successHomeText: {
    fontSize: 13,
    color: "#777777",
  },
});
