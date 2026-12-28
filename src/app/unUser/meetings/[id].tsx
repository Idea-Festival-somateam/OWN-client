import { closedLabel } from "@/utils/post";
import { openGoogleMaps } from "@/utils/maps";
import { Ionicons } from "@expo/vector-icons";
import { PostInfo } from "@/components/PostOptions";
import { Image } from "expo-image";
import { usePost } from "@/api/usePosts";
import React from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  StatusBar,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import RepresentCommon from "../../../../image/representCommon.svg";
import CalendarIcon from "../../../../image/calendar.svg";
import ClockIcon from "../../../../image/clock.svg";
import PinIcon from "../../../../image/pin.svg";
import UsersIcon from "../../../../image/users.svg";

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

  const { id } = useLocalSearchParams<{ id: string }>();

  const { meeting, query } = usePost(id);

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

  // 모집 인원 확인
  const isClosed = meeting.status !== "OPEN";

  // 참여 버튼: 로그인 안내를 거쳐, 로그인하면 같은 모임 상세(회원용)로 돌아온다.
  const handleJoin = () => {
    if (isClosed) return;

    router.push({
      pathname: "/login-required",
      params: { returnTo: "/meetings/" + id },
    });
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

        <View style={styles.topButton} />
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
          { paddingBottom: Math.max(insets.bottom, 12) },
        ]}
      >
        <Pressable
          style={[styles.joinButton, isClosed && styles.closedButton]}
          onPress={handleJoin}
          disabled={isClosed}
        >
          <Text style={styles.joinButtonText}>
            {isClosed ? "모집이 마감되었어요" : "로그인 후 참여해요"}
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
