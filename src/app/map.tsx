import { useSession } from "@/stores/session";
import { useSports } from "@/api/usePosts";
import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "expo-router";

import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Linking,
  Alert,
  Modal,
} from "react-native";

import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import HomeIcon from "../../image/Icon home.svg";
import SearchIcon from "../../image/Icon search.svg";
import MapIcon from "../../image/Icon map.svg";
import ChatIcon from "../../image/Icon chat.svg";
import UserIcon from "../../image/Icon user.svg";

import { ListStatus } from "@/components/ListStatus";
import { useMyLocation } from "@/hooks/useMyLocation";
import { usePosts } from "@/hooks/usePosts";
import { useRegions } from "@/hooks/useRegions";
import type { PostSummary } from "@/types/meeting";
import {
  formatStart,
  membersLabel,
  sportCodeOf,
  sportLabel,
} from "@/utils/post";

// 서버는 좌표를 주지 않는다. 그림 지도 위의 정해진 자리에 모임을 차례로 놓는다.
const PINS = [
  { top: 25, left: 65, color: "#F18B68" },
  { top: 16, left: 12, color: "#80A9E8" },
  { top: 55, left: 70, color: "#80CDBA" },
  { top: 62, left: 14, color: "#B6A0E5" },
];

const fallbackSports = ["전체", "러닝", "농구", "배드민턴"];

export default function MapScreen() {
  const options = useSports().data;
  const categories = options?.length
    ? ["전체", ...options.map((item) => item.name)]
    : fallbackSports;
  const loggedIn = useSession((s) => s.isLoggedIn);
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [selectedCategory, setSelectedCategory] = useState("전체");
  const [selectedMeeting, setSelectedMeeting] = useState<PostSummary | null>(
    null,
  );
  const { labelOf } = useRegions();

  const [page, setOffset] = useState(0);
  const meetings = usePosts({
    sport:
      options?.find((item) => item.name === selectedCategory)?.code ??
      sportCodeOf(selectedCategory),
    size: PINS.length,
  });

  const offset = meetings.posts.length > page ? page : 0;

  // 위치 권한이 막혀 있으면 이유를 알려준다 (피그마 G-07). 확인을 누르면 닫고 지도는 그대로 볼 수 있다.
  const location = useMyLocation();
  const locationStatus = location.data?.status;
  // 닫은 결과를 기억해 둔다. 다시 확인해서 또 거부되면(결과 시각이 바뀌면) 다시 띄운다.
  const [dismissedAt, setDismissedAt] = useState(0);
  const permissionNotice =
    locationStatus === "denied" && location.dataUpdatedAt !== dismissedAt;
  const closeNotice = () => setDismissedAt(location.dataUpdatedAt);

  // 거부했다가 허용하면 (설정에서 돌아온 경우 포함) 앱을 다시 켜지 않아도 주변 모임을 새로 받는다.
  const lastStatus = useRef(locationStatus);
  const { refetch: refetchMeetings } = meetings;
  useEffect(() => {
    if (lastStatus.current === "denied" && locationStatus === "ok")
      refetchMeetings();
    lastStatus.current = locationStatus;
  }, [locationStatus, refetchMeetings]);

  // 내 위치를 누르면 권한을 다시 묻고, 다시 물을 수 없으면 휴대폰 설정을 연다.
  const handleMyLocation = async () => {
    const { data, dataUpdatedAt } = await location.refetch();
    if (data?.status === "denied" && !data.canAskAgain) {
      // 설정으로 보내는 경우에는 안내를 다시 띄우지 않는다.
      setDismissedAt(dataUpdatedAt);
      await Linking.openSettings();
    }
  };

  const handleGoogleMaps = async (address: string) => {
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      address,
    )}`;

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("오류", "Google 지도를 열 수 없습니다.");
    }
  };

  const handleDetail = (postId: number) => {
    router.push(`${loggedIn ? "" : "/unUser"}/meetings/${postId}` as const);
  };

  const navigate = (page: string) => {
    if (!loggedIn && page === "home") return router.replace("/unUser/home");
    if (page === "home") {
      router.replace("/home" as any);
    } else {
      router.push(`/${page}` as any);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* 상단 영역 */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <View style={styles.titleRow}>
          <View>
            <Text style={styles.title}>주변 운동 모임</Text>
            <Text style={styles.subtitle}>
              지도에서 내 근처 운동 메이트를 찾아봐요.
            </Text>
          </View>

          <Pressable
            style={styles.googleButton}
            onPress={() => handleGoogleMaps("내 주변 운동장")}
          >
            <Text style={styles.googleButtonText}>Google 지도 ↗</Text>
          </Pressable>
        </View>

        {/* 카테고리 */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryContainer}
        >
          {categories.map((category) => (
            <Pressable
              key={category}
              style={[
                styles.categoryButton,
                selectedCategory === category && styles.selectedCategory,
              ]}
              onPress={() => {
                setSelectedCategory(category);
                setOffset(0);
                setSelectedMeeting(null);
              }}
            >
              <Text
                style={[
                  styles.categoryText,
                  selectedCategory === category && styles.selectedCategoryText,
                ]}
              >
                {category}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* 지도 영역 */}
      <View style={styles.mapArea}>
        <View style={styles.mapTiles}>
          <View style={[styles.road, styles.roadHorizontal1]} />
          <View style={[styles.road, styles.roadHorizontal2]} />
          <View style={[styles.road, styles.roadVertical1]} />
          <View style={[styles.road, styles.roadVertical2]} />
          <View style={[styles.road, styles.roadVertical3]} />

          <View style={[styles.park, styles.park1]} />
          <View style={[styles.park, styles.park2]} />
          <View style={[styles.park, styles.park3]} />
          <View style={[styles.park, styles.park4]} />

          <View style={[styles.building, styles.building1]} />
          <View style={[styles.building, styles.building2]} />
          <View style={[styles.building, styles.building3]} />
          <View style={[styles.building, styles.building4]} />
          <View style={[styles.building, styles.building5]} />

          <Text style={styles.areaText}>치평동</Text>
          <Text style={[styles.areaText, styles.areaText2]}>상무지구</Text>
        </View>

        {/* 주변 모임 표시 */}
        <View style={styles.nearbyLabel}>
          <View style={styles.blueDot} />
          <Text style={styles.nearbyText}>내 주변 모임</Text>
        </View>

        {/* 내 위치 */}
        <Pressable
          style={styles.myLocation}
          onPress={handleMyLocation}
          disabled={location.isFetching}
          accessibilityRole="button"
          accessibilityLabel="내 위치 다시 확인"
        >
          <View style={styles.myLocationDot} />
          <Text style={styles.myLocationText}>
            {location.isFetching ? "위치 확인 중" : "내 위치"}
          </Text>
        </Pressable>

        {/* 모임 핀 */}
        {meetings.posts
          .slice(offset, offset + PINS.length)
          .map((meeting, index) => (
            <Pressable
              key={meeting.postId}
              style={[
                styles.pin,
                {
                  top: `${PINS[index].top}%`,
                  left: `${PINS[index].left}%`,
                },
              ]}
              onPress={() => setSelectedMeeting(meeting)}
            >
              <View
                style={[
                  styles.pinHead,
                  { backgroundColor: PINS[index].color },
                  selectedMeeting?.postId === meeting.postId &&
                    styles.selectedPin,
                ]}
              >
                <View style={styles.pinInner} />
              </View>

              <View style={styles.pinLabel}>
                <Text style={styles.pinLabelText}>
                  {sportLabel(meeting.sport, meeting.sportOther)}
                </Text>
              </View>
            </Pressable>
          ))}

        {/* 안내 문구 */}
        {!selectedMeeting && (
          <View style={styles.guide}>
            {meetings.posts.length > 0 ? (
              <>
                <Text style={styles.guideText}>
                  핀을 눌러 장소를 확인하세요. 핀 위치는 실제와 달라요.
                </Text>
                {offset > 0 && (
                  <Text onPress={() => setOffset(offset - PINS.length)}>
                    이전 모임
                  </Text>
                )}
                {(meetings.hasNextPage ||
                  meetings.posts.length > offset + PINS.length) && (
                  <Text
                    disabled={meetings.isFetching}
                    onPress={async () => {
                      const next = offset + PINS.length;
                      if (
                        meetings.posts.length > next ||
                        ((await meetings.fetchNextPage()).data?.pages.flatMap(
                          (p) => p.content,
                        ).length ?? 0) > next
                      )
                        setOffset(next);
                    }}
                  >
                    다음 모임
                  </Text>
                )}
              </>
            ) : (
              <ListStatus
                loading={meetings.isPending}
                error={meetings.error}
                emptyText="모집 중인 모임이 없어요."
                onRetry={meetings.refetch}
              />
            )}
          </View>
        )}

        {/* 선택한 모임 카드 */}
        {selectedMeeting && (
          <View style={styles.selectedCard}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardLabel}>선택한 모임</Text>

              <Pressable onPress={() => setSelectedMeeting(null)} hitSlop={10}>
                <Text style={styles.closeButton}>✕</Text>
              </Pressable>
            </View>

            <Text style={styles.cardTitle}>{selectedMeeting.title}</Text>

            <Text style={styles.cardInfo}>
              {formatStart(selectedMeeting.startAt)} · {selectedMeeting.place}
            </Text>

            <Text style={styles.cardMembers}>
              참여 인원 {membersLabel(selectedMeeting)}
            </Text>

            <View style={styles.cardButtons}>
              <Pressable
                style={styles.detailButton}
                onPress={() => handleDetail(selectedMeeting.postId)}
              >
                <Text style={styles.detailButtonText}>자세히 보기</Text>
              </Pressable>

              <Pressable
                style={styles.mapButton}
                onPress={() =>
                  handleGoogleMaps(
                    `${labelOf(selectedMeeting.region)} ${selectedMeeting.place}`,
                  )
                }
              >
                <Text style={styles.mapButtonText}>Google 지도에서 보기</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>

      {/* 위치 권한 안내 */}
      <Modal
        visible={permissionNotice}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeNotice}
      >
        <View style={styles.noticeOverlay}>
          <View style={styles.noticeBox} accessibilityRole="alert">
            <Text style={styles.noticeTitle}>위치 권한이 필요해요</Text>
            <Text style={styles.noticeText}>
              주변 모임을 보려면 위치 접근을 허용해 주세요.
            </Text>
            <Pressable
              style={styles.noticeButton}
              onPress={closeNotice}
              accessibilityRole="button"
            >
              <Text style={styles.noticeButtonText}>확인</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* 공통 하단 내비게이션 */}
      <View
        style={[
          styles.bottomNavigation,
          { bottom: Math.max(insets.bottom, 6) },
        ]}
      >
        {[
          { name: "home", route: "home", icon: HomeIcon },
          { name: "search", route: "explore", icon: SearchIcon },
          { name: "map", route: "map", icon: MapIcon },
          { name: "chat", route: "chats", icon: ChatIcon },
          { name: "user", route: "profile", icon: UserIcon },
        ].map((item, index) => {
          const IconComponent = item.icon;

          return (
            <Pressable
              key={item.name}
              style={styles.navItem}
              onPress={() => navigate(item.route)}
            >
              <IconComponent width={23} height={23} />

              {index === 2 && <View style={styles.activeDot} />}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  header: {
    paddingHorizontal: 24,
    backgroundColor: "#FFFFFF",
    zIndex: 2,
  },

  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  title: {
    fontSize: 25,
    fontWeight: "800",
    color: "#111111",
  },

  subtitle: {
    fontSize: 14,
    color: "#999999",
    marginTop: 10,
  },

  googleButton: {
    backgroundColor: "#F5F6F8",
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 25,
  },

  googleButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#333333",
  },

  categoryContainer: {
    flexDirection: "row",
    gap: 10,
    paddingVertical: 26,
  },

  categoryButton: {
    minWidth: 75,
    backgroundColor: "#F5F6F8",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: "center",
  },

  selectedCategory: {
    backgroundColor: "#111111",
  },

  categoryText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#333333",
  },

  selectedCategoryText: {
    color: "#FFFFFF",
  },

  mapArea: {
    flex: 1,
    backgroundColor: "#F2F5F2",
    overflow: "hidden",
    position: "relative",
  },

  mapTiles: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "#F2F5F2",
  },

  road: {
    position: "absolute",
    backgroundColor: "#FFFFFF",
  },

  roadHorizontal1: {
    top: "23%",
    left: 0,
    width: "100%",
    height: 24,
  },

  roadHorizontal2: {
    top: "54%",
    left: 0,
    width: "100%",
    height: 20,
  },

  roadVertical1: {
    left: "25%",
    top: 0,
    width: 22,
    height: "100%",
  },

  roadVertical2: {
    left: "59%",
    top: 0,
    width: 25,
    height: "100%",
  },

  roadVertical3: {
    left: "88%",
    top: 0,
    width: 17,
    height: "100%",
  },

  park: {
    position: "absolute",
    backgroundColor: "#DCEBD9",
    borderRadius: 18,
  },

  park1: {
    top: "3%",
    left: "5%",
    width: "24%",
    height: "15%",
  },

  park2: {
    top: "33%",
    left: "7%",
    width: "30%",
    height: "13%",
  },

  park3: {
    top: "62%",
    left: "65%",
    width: "32%",
    height: "15%",
  },

  park4: {
    top: "83%",
    left: "30%",
    width: "35%",
    height: "13%",
  },

  building: {
    position: "absolute",
    backgroundColor: "#E4EAE7",
    borderRadius: 12,
  },

  building1: {
    top: "4%",
    left: "38%",
    width: "22%",
    height: "13%",
  },

  building2: {
    top: "5%",
    left: "72%",
    width: "23%",
    height: "13%",
  },

  building3: {
    top: "35%",
    left: "38%",
    width: "17%",
    height: "15%",
  },

  building4: {
    top: "63%",
    left: "5%",
    width: "20%",
    height: "14%",
  },

  building5: {
    top: "67%",
    left: "39%",
    width: "22%",
    height: "12%",
  },

  areaText: {
    position: "absolute",
    top: "31%",
    right: "15%",
    color: "#A0A5A3",
    fontSize: 12,
  },

  areaText2: {
    top: "58%",
    left: "36%",
    right: undefined,
  },

  nearbyLabel: {
    position: "absolute",
    top: 18,
    left: 18,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 25,
  },

  blueDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: "#5596E8",
    marginRight: 7,
  },

  nearbyText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#333333",
  },

  noticeOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.35)",
    justifyContent: "center",
    paddingHorizontal: 24,
  },

  noticeBox: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 26,
    paddingBottom: 20,
  },

  noticeTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#111111",
  },

  noticeText: {
    fontSize: 13,
    color: "#555B66",
    marginTop: 10,
  },

  noticeButton: {
    height: 44,
    borderRadius: 22,
    backgroundColor: "#111111",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 22,
  },

  noticeButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  myLocation: {
    position: "absolute",
    top: "53%",
    left: "38%",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 15,
    paddingVertical: 7,
    borderRadius: 20,
  },

  myLocationDot: {
    width: 18,
    height: 18,
    borderRadius: 10,
    borderWidth: 5,
    borderColor: "#5596E8",
    backgroundColor: "#FFFFFF",
    marginBottom: 4,
  },

  myLocationText: {
    fontSize: 11,
    color: "#5596E8",
    fontWeight: "700",
  },

  pin: {
    position: "absolute",
    alignItems: "center",
    zIndex: 3,
  },

  pinHead: {
    width: 23,
    height: 23,
    borderRadius: 15,
    borderBottomLeftRadius: 4,
    transform: [{ rotate: "-45deg" }],
    alignItems: "center",
    justifyContent: "center",
  },

  selectedPin: {
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },

  pinInner: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#FFFFFF",
  },

  pinLabel: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    paddingHorizontal: 17,
    paddingVertical: 9,
    marginTop: 7,
    minWidth: 80,
    alignItems: "center",
  },

  pinLabelText: {
    fontSize: 12,
    color: "#333333",
    fontWeight: "700",
  },

  guide: {
    position: "absolute",
    bottom: 90,
    left: 18,
    right: 18,
    backgroundColor: "#FFFFFF",
    borderRadius: 25,
    paddingVertical: 14,
    alignItems: "center",
  },

  guideText: {
    fontSize: 12,
    color: "#999999",
  },

  selectedCard: {
    position: "absolute",
    bottom: 90,
    left: 18,
    right: 18,
    backgroundColor: "#FFFFFF",
    borderRadius: 25,
    padding: 20,
    zIndex: 5,
    elevation: 8,
  },

  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },

  cardLabel: {
    fontSize: 12,
    color: "#999999",
  },

  closeButton: {
    fontSize: 17,
    color: "#999999",
  },

  cardTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#111111",
    marginBottom: 10,
  },

  cardInfo: {
    fontSize: 12,
    color: "#888888",
    marginBottom: 8,
  },

  cardMembers: {
    fontSize: 12,
    color: "#888888",
    marginBottom: 20,
  },

  cardButtons: {
    flexDirection: "row",
    gap: 10,
  },

  detailButton: {
    flex: 1,
    backgroundColor: "#F5F6F8",
    borderRadius: 15,
    paddingVertical: 15,
    alignItems: "center",
  },

  detailButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111111",
  },

  mapButton: {
    flex: 1.35,
    backgroundColor: "#111111",
    borderRadius: 15,
    paddingVertical: 15,
    alignItems: "center",
  },

  mapButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  // 홈 화면과 동일한 공통 내비게이션
  bottomNavigation: {
    position: "absolute",
    left: 24,
    right: 24,
    height: 64,
    backgroundColor: "#111111",
    borderRadius: 35,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 8,
  },

  navItem: {
    flex: 1,
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },

  activeDot: {
    position: "absolute",
    bottom: 4,
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#FFFFFF",
  },
});
