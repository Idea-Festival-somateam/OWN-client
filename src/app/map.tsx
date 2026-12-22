import { usePosts } from "@/api/usePosts";
import { useSession } from "@/stores/session";
import React, { useState } from "react";
import { useRouter } from "expo-router";

import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Linking,
  Alert,
} from "react-native";

import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import HomeIcon from "../../image/Icon home.svg";
import SearchIcon from "../../image/Icon search.svg";
import MapIcon from "../../image/Icon map.svg";
import ChatIcon from "../../image/Icon chat.svg";
import UserIcon from "../../image/Icon user.svg";

export default function MapScreen() {
  const loggedIn = useSession((s) => s.isLoggedIn);
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [selectedCategory, setSelectedCategory] = useState("전체");
  const { feed, filteredMeetings, categories } = usePosts("", selectedCategory);
  const [selectedMeeting, setSelectedMeeting] = useState<
    (typeof filteredMeetings)[number] | null
  >(null);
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

  const handleDetail = (id: string) => {
    router.push(`${loggedIn ? "" : "/unUser"}/meetings/${id}` as any);
  };

  const navigate = (page: string) => {
    if (!loggedIn && page === "home") {
      router.replace("/unUser/home");
      return;
    }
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
            <Text style={styles.title}>운동 모임 장소</Text>
            <Text style={styles.subtitle}>
              모임을 선택하면 지도에서 장소를 검색할 수 있어요.
            </Text>
          </View>

          <Pressable
            style={styles.googleButton}
            onPress={() => handleGoogleMaps("광주광역시")}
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
        </View>
        <ScrollView
          style={{ margin: 16, marginBottom: selectedMeeting ? 245 : 95 }}
        >
          {filteredMeetings.map((m) => (
            <Pressable
              style={{
                backgroundColor: "white",
                borderRadius: 16,
                padding: 16,
                marginBottom: 10,
              }}
              key={m.id}
              onPress={() => setSelectedMeeting(m)}
            >
              <Text style={{ fontWeight: "700" }}>{m.title}</Text>
              <Text>
                {m.location} · {m.date}
              </Text>
            </Pressable>
          ))}
          {feed.isFetching && <Text>불러오는 중이에요.</Text>}
          {feed.isError && (
            <Text onPress={() => feed.refetch()}>조회 실패 · 다시 시도</Text>
          )}
          {feed.isSuccess && !filteredMeetings.length && (
            <Text>모임이 없어요.</Text>
          )}
          {feed.hasNextPage && (
            <Text
              disabled={feed.isFetching}
              onPress={() => feed.fetchNextPage()}
            >
              더 보기
            </Text>
          )}
        </ScrollView>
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
              {selectedMeeting.time} · {selectedMeeting.location}
            </Text>

            <Text style={styles.cardMembers}>
              참여 인원 {selectedMeeting.members}
            </Text>

            <View style={styles.cardButtons}>
              <Pressable
                style={styles.detailButton}
                onPress={() => handleDetail(selectedMeeting.id)}
              >
                <Text style={styles.detailButtonText}>자세히 보기</Text>
              </Pressable>

              <Pressable
                style={styles.mapButton}
                onPress={() =>
                  handleGoogleMaps("광주광역시 " + selectedMeeting.location)
                }
              >
                <Text style={styles.mapButtonText}>Google 지도에서 보기</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>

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
