import React from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  StatusBar,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import RepresentCommon from "../../../image/representCommon.svg";
import CalendarIcon from "../../../image/calendar.svg";
import ClockIcon from "../../../image/clock.svg";
import PinIcon from "../../../image/pin.svg";
import UsersIcon from "../../../image/users.svg";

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

const meetingData = [
  {
    id: "1",
    title: "퇴근 후 가볍게 3km",
    description: "처음 오시는 분도 편하게 함께 달려요.",
    category: "러닝",
    host: "달리기 좋아하는 민지",
    hostedCount: "모임 8회 진행",
    date: "12월 10일 (목)",
    time: "19:30 – 20:30",
    location: "상무공원 서쪽 입구",
    members: "3 / 6명",
    remaining: "3자리 남음",
  },
  {
    id: "2",
    title: "주말 아침 3대3 농구",
    description: "주말 아침 가볍게 농구 한 게임 함께해요.",
    category: "농구",
    host: "농구 좋아하는 준호",
    hostedCount: "모임 5회 진행",
    date: "12월 12일 (토)",
    time: "09:00 – 10:30",
    location: "상무공원 농구장",
    members: "4 / 6명",
    remaining: "2자리 남음",
  },
  {
    id: "3",
    title: "초보끼리 배드민턴",
    description: "배드민턴을 처음 시작하는 분들도 환영해요.",
    category: "배드민턴",
    host: "배드민턴 메이트 수아",
    hostedCount: "모임 3회 진행",
    date: "12월 13일 (일)",
    time: "10:00 – 11:30",
    location: "치평동 실내 체육관",
    members: "2 / 4명",
    remaining: "2자리 남음",
  },
  {
    id: "4",
    title: "저녁 한강 러닝 모임",
    description: "저녁 공기를 마시며 함께 달려요.",
    category: "러닝",
    host: "러닝 메이트 현우",
    hostedCount: "모임 6회 진행",
    date: "12월 10일 (목)",
    time: "20:00 – 21:00",
    location: "운천저수지 입구",
    members: "5 / 8명",
    remaining: "3자리 남음",
  },
  {
    id: "5",
    title: "농구 자유롭게 같이 해요",
    description: "실력 상관없이 편하게 농구 즐기실 분!",
    category: "농구",
    host: "농구하는 태민",
    hostedCount: "모임 4회 진행",
    date: "12월 12일 (토)",
    time: "14:00 – 15:30",
    location: "상무시민공원 농구장",
    members: "3 / 6명",
    remaining: "3자리 남음",
  },
  {
    id: "6",
    title: "배드민턴 초보 환영!",
    description: "서로 알려주면서 즐겁게 운동해요.",
    category: "배드민턴",
    host: "콕콕 메이트 지우",
    hostedCount: "모임 2회 진행",
    date: "12월 12일 (토)",
    time: "16:00 – 17:00",
    location: "치평동 실내 체육관",
    members: "3 / 4명",
    remaining: "1자리 남음",
  },
  {
    id: "7",
    title: "아침 상쾌하게 5km 러닝",
    description: "천천히 페이스를 맞춰 5km 달려봐요.",
    category: "러닝",
    host: "아침 러너 서연",
    hostedCount: "모임 9회 진행",
    date: "12월 13일 (일)",
    time: "07:30 – 08:30",
    location: "풍암호수공원 입구",
    members: "4 / 8명",
    remaining: "4자리 남음",
  },
  {
    id: "8",
    title: "퇴근 후 농구 한 게임",
    description: "퇴근하고 가볍게 농구하고 가요.",
    category: "농구",
    host: "농구 메이트 도윤",
    hostedCount: "모임 7회 진행",
    date: "12월 10일 (목)",
    time: "19:00 – 20:00",
    location: "상무공원 농구장",
    members: "5 / 10명",
    remaining: "5자리 남음",
  },
  {
    id: "9",
    title: "주말 배드민턴 메이트 구해요",
    description: "주말에 함께 운동할 메이트를 찾고 있어요.",
    category: "배드민턴",
    host: "셔틀콕 민서",
    hostedCount: "모임 3회 진행",
    date: "12월 13일 (일)",
    time: "13:00 – 14:30",
    location: "치평동 실내 체육관",
    members: "2 / 6명",
    remaining: "4자리 남음",
  },
  {
    id: "10",
    title: "함께 달리는 저녁 러닝",
    description: "혼자 달리기 지루하다면 같이 달려요!",
    category: "러닝",
    host: "러닝 메이트 유진",
    hostedCount: "모임 10회 진행",
    date: "12월 11일 (금)",
    time: "20:30 – 21:30",
    location: "운천저수지 산책로",
    members: "6 / 8명",
    remaining: "2자리 남음",
  },
  {
    id: "11",
    title: "초보 농구 연습 모임",
    description: "기본기부터 차근차근 연습해 봐요.",
    category: "농구",
    host: "농구 초보 탈출 민석",
    hostedCount: "모임 2회 진행",
    date: "12월 13일 (일)",
    time: "15:00 – 16:30",
    location: "상무공원 농구장",
    members: "2 / 5명",
    remaining: "3자리 남음",
  },
  {
    id: "12",
    title: "가볍게 즐기는 배드민턴",
    description: "부담 없이 즐겁게 운동할 분들을 기다려요.",
    category: "배드민턴",
    host: "배드민턴 메이트 하은",
    hostedCount: "모임 5회 진행",
    date: "12월 12일 (토)",
    time: "11:00 – 12:00",
    location: "치평동 실내 체육관",
    members: "3 / 6명",
    remaining: "3자리 남음",
  },
];

// 현재 인원과 모집 정원을 비교해 모집 완료 여부 확인
const isRecruitmentClosed = (members: string) => {
  const [current, total] = members
    .replace("명", "")
    .split("/")
    .map((value) => Number(value.trim()));

  return current >= total;
};

export default function MeetingDetail() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  const meeting = meetingData.find((item) => item.id === String(id));

  if (!meeting) {
    return (
      <View style={styles.notFound}>
        <Text style={styles.notFoundText}>모임 정보를 찾을 수 없어요.</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backText}>뒤로 가기</Text>
        </Pressable>
      </View>
    );
  }

  const isClosed = isRecruitmentClosed(meeting.members);

  const handleReport = () => {
    router.push({
      pathname: "/report",
      params: {
        meetingId: meeting.id,
        hostName: meeting.host,
      },
    } as any);
  };

  const handleJoin = () => {
    if (isClosed) return;

    Alert.alert("모임 참여", `${meeting.title} 모임에 참여 신청할까요?`, [
      {
        text: "취소",
        style: "cancel",
      },
      {
        text: "신청하기",
        onPress: () => {
          Alert.alert("참여 신청 완료", "모임 참여 신청이 완료되었어요!");
        },
      },
    ]);
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />

      {/* 상단 헤더 */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable style={styles.topButton} onPress={() => router.back()}>
          <Text style={styles.backIcon}>‹</Text>
        </Pressable>

        <Text style={styles.topTitle}>모임 정보</Text>

        <Pressable style={styles.topButton} onPress={handleReport}>
          <Text style={styles.moreIcon}>•••</Text>
        </Pressable>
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
              {isClosed ? "모집 완료" : "모집 중"}
            </Text>
          </View>

          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{meeting.category}</Text>
          </View>
        </View>

        {/* 제목 및 소개 */}
        <Text style={styles.meetingTitle}>{meeting.title}</Text>

        <Text style={styles.description}>{meeting.description}</Text>

        <View style={styles.divider} />

        {/* 작성자 */}
        <Pressable style={styles.hostRow}>
          <View style={styles.hostAvatar}>
            <Text style={styles.hostAvatarText}>{meeting.host.charAt(0)}</Text>
          </View>

          <View style={styles.hostInfo}>
            <Text style={styles.hostName}>{meeting.host}</Text>
            <Text style={styles.hostSubText}>
              호스트 · {meeting.hostedCount}
            </Text>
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

        {/* 지도 확인 */}
        <Pressable
          style={styles.mapButton}
          onPress={() => router.push("/map" as any)}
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
          { paddingBottom: Math.max(insets.bottom, 12) },
        ]}
      >
        <Pressable
          style={[styles.joinButton, isClosed && styles.closedButton]}
          onPress={handleJoin}
          disabled={isClosed}
        >
          <Text style={styles.joinButtonText}>
            {isClosed ? "모집이 마감되었어요" : "모임 참여하기"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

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
});
