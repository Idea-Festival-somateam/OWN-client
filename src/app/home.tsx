import { useSession } from "@/stores/session";

import { usePosts } from "@/api/usePosts";
import { Redirect, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ScrollView,
  Keyboard,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import BellIcon from "../../image/Icon bell.svg";
import ChatIcon from "../../image/Icon chat.svg";
import HomeIcon from "../../image/Icon home.svg";
import MapIcon from "../../image/Icon map.svg";
import SearchTabIcon from "../../image/Icon search.svg";
import UserIcon from "../../image/Icon user.svg";
import PinIcon from "../../image/pin.svg";
import SearchIcon from "../../image/search Icon.svg";
import Wordmark from "../../image/wordmark.svg";

import { api } from "@/api/client";
import { useQuery } from "@tanstack/react-query";

const COLORS = {
  black: "#111111",
  white: "#FFFFFF",
  peach: "#FFF7F3",
  orange: "#F37448",
  gray: "#F5F6F8",
  text: "#555B66",
  subText: "#969DA8",
  border: "#EAECEF",
};

function AppIcon({
  name,
  color = COLORS.black,
  size = 24,
}: {
  name: string;
  color?: string;
  size?: number;
}) {
  const common = {
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    fill: "none" as const,
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === "plus" && <Path d="M12 5V19M5 12H19" {...common} />}
    </Svg>
  );
}

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const loggedIn = useSession((s) => s.isLoggedIn);
  const following = usePosts("", "전체", {}, true);
  const latest = following.filteredMeetings[0];
  const hasUnread =
    (useQuery({
      queryKey: ["unread"],
      enabled: loggedIn,
      queryFn: async () =>
        (await api.get<{ count: number }>("/v1/notifications/unread-count"))
          .data.count,
      retry: false,
    }).data ?? 0) > 0;

  const [selectedCategory, setSelectedCategory] = useState("전체");
  const [searchText, setSearchText] = useState("");
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showSubscription = Keyboard.addListener("keyboardDidShow", () =>
      setKeyboardVisible(true),
    );

    const hideSubscription = Keyboard.addListener("keyboardDidHide", () =>
      setKeyboardVisible(false),
    );

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  // 모임 상세 페이지 이동: [id].tsx에 모임 ID 전달
  const handleMeetingPress = (id: string) => {
    router.push({
      pathname: "/meetings/[id]",
      params: { id },
    });
  };

  const navigate = (page: string) => {
    if (page === "home") {
      router.replace("/home");
    } else {
      router.push(`/${page}` as any);
    }
  };

  // 카테고리 및 검색어에 따른 모임 필터링
  const { feed, categories, filteredMeetings } = usePosts(
    searchText,
    selectedCategory,
  );
  if (!loggedIn) return <Redirect href="/login" />;

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />

      {/* 상단 영역 */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <View style={styles.topRow}>
          <Wordmark width={74} height={27} />

          <Pressable
            style={styles.bellButton}
            onPress={() => router.push("/notifications" as any)}
            hitSlop={10}
          >
            <BellIcon width={28} height={28} />
            {hasUnread && <View style={styles.bellUnreadDot} />}
          </Pressable>
        </View>

        {/* 위치 */}
        <Pressable style={styles.location}>
          <PinIcon width={13} height={13} />
          <Text style={styles.locationText}>광주 전체</Text>
        </Pressable>

        {/* 홈 소개 */}
        <View style={styles.intro}>
          <Text style={styles.mainTitle}>운동은 같이하면 더 즐거워요</Text>
          <Text style={styles.subtitle}>
            광주에서 모집 중인 모임을 찾아봐요.
          </Text>
        </View>

        {/* 검색창 */}
        <View style={styles.searchBox}>
          <SearchIcon width={19} height={19} />
          <TextInput
            style={styles.searchInput}
            placeholder="러닝, 농구, 동네 검색"
            placeholderTextColor="#A2A8B1"
            value={searchText}
            onChangeText={setSearchText}
          />
        </View>

        {/* 카테고리 */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={styles.categoryRow}
        >
          {categories.map((category) => {
            const selected = selectedCategory === category;

            return (
              <Pressable
                key={category}
                onPress={() => setSelectedCategory(category)}
                style={[
                  styles.categoryButton,
                  selected && styles.categorySelected,
                ]}
              >
                <Text
                  style={[
                    styles.categoryText,
                    selected && styles.categorySelectedText,
                  ]}
                >
                  {category}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* 홈 콘텐츠 */}
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <View style={styles.orangeBar} />
            <Text style={styles.sectionTitle}>지금 참여할 수 있는 모임</Text>
          </View>

          <Pressable onPress={() => router.push("/explore" as any)}>
            <Text style={styles.moreText}>더 보기 ›</Text>
          </Pressable>
        </View>

        {/* 모집글 목록 */}
        {filteredMeetings.map((meeting, index) => (
          <Pressable
            key={meeting.id}
            style={[
              styles.meetingCard,
              index === filteredMeetings.length - 1 && styles.lastMeetingCard,
            ]}
            onPress={() => handleMeetingPress(meeting.id)}
          >
            <View style={styles.meetingImage} />

            <View style={styles.meetingInfo}>
              <Text style={styles.meetingTitle} numberOfLines={1}>
                {meeting.title}
              </Text>

              <Text style={styles.meetingDate}>
                {meeting.date} · {meeting.location}
              </Text>

              <View style={styles.meetingMeta}>
                <Text style={styles.meetingMetaText}>{meeting.category}</Text>
                <Text style={styles.metaDot}>·</Text>
                <Text style={styles.meetingMetaText}>{meeting.members}</Text>
              </View>
            </View>

            {meeting.tag !== "" && (
              <View style={styles.tag}>
                <Text style={styles.tagText}>{meeting.tag}</Text>
              </View>
            )}
          </Pressable>
        ))}

        {feed.isFetching && <Text>모임을 불러오는 중이에요.</Text>}
        {feed.isError ? (
          <Text onPress={() => feed.refetch()}>모임 조회 실패 · 다시 시도</Text>
        ) : (
          feed.hasNextPage && (
            <Text
              disabled={feed.isFetching}
              onPress={() => feed.fetchNextPage()}
            >
              더 보기
            </Text>
          )
        )}
        {!feed.isPending && !feed.isError && filteredMeetings.length === 0 && (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>조건에 맞는 모임이 없어요.</Text>
          </View>
        )}

        {/* 팔로잉 메이트 */}
        <View style={styles.followingSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>팔로잉 메이트의 모임</Text>

            <Pressable onPress={() => router.push("/following" as any)}>
              <Text style={styles.moreText}>더 보기 ›</Text>
            </Pressable>
          </View>

          {latest ? (
            <Pressable
              style={styles.followingCard}
              onPress={() => handleMeetingPress(latest.id)}
            >
              <View style={styles.profileCircle}>
                <Text style={styles.profileEmoji}>
                  {latest.author.charAt(0)}
                </Text>
              </View>

              <View style={styles.followingInfo}>
                <Text style={styles.followingTitle}>
                  {latest.author} 님이 만든 모임
                </Text>
                <Text style={styles.followingDescription}>
                  {latest.title} · {latest.remaining}
                </Text>
              </View>
            </Pressable>
          ) : (
            <Text>
              {following.feed.isPending
                ? "불러오는 중이에요."
                : following.feed.isError
                  ? "팔로잉 모임 조회에 실패했어요."
                  : "팔로잉 모임이 없어요."}
            </Text>
          )}
        </View>
      </ScrollView>

      {/* 키보드가 보일 때 버튼과 내비게이션 숨기기 */}
      {!keyboardVisible && (
        <>
          <Pressable
            style={[
              styles.floatingButton,
              {
                bottom: Math.max(insets.bottom, 6) + 72,
              },
            ]}
            onPress={() => router.push("/meetings/create/sport")}
          >
            <AppIcon name="plus" color={COLORS.white} size={27} />
          </Pressable>

          {/* 하단 내비게이션 */}
          <View
            style={[
              styles.bottomNavigation,
              { bottom: Math.max(insets.bottom, 6) },
            ]}
          >
            {[
              { name: "home", route: "home", icon: HomeIcon },
              { name: "search", route: "explore", icon: SearchTabIcon },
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
                  {index === 0 && <View style={styles.activeDot} />}
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  header: {
    paddingHorizontal: 28,
    backgroundColor: COLORS.white,
  },
  topRow: {
    height: 36,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  bellButton: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  bellUnreadDot: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: "#FF3B4E",
    borderWidth: 1,
    borderColor: "#FFFFFF",
  },
  location: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    gap: 5,
  },
  locationText: {
    fontSize: 12,
    color: COLORS.text,
    fontWeight: "500",
  },
  arrow: {
    color: COLORS.text,
    fontSize: 12,
  },
  intro: {
    marginTop: 28,
    marginBottom: 19,
  },
  mainTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: COLORS.black,
    letterSpacing: -0.6,
  },
  subtitle: {
    marginTop: 7,
    fontSize: 12,
    color: COLORS.subText,
  },
  searchBox: {
    height: 51,
    borderRadius: 17,
    backgroundColor: COLORS.gray,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 12,
    color: COLORS.black,
  },
  categoryRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
    marginBottom: 12,
  },
  categoryButton: {
    height: 35,
    minWidth: 65,
    paddingHorizontal: 15,
    borderRadius: 22,
    backgroundColor: COLORS.gray,
    alignItems: "center",
    justifyContent: "center",
  },
  categorySelected: {
    backgroundColor: COLORS.black,
  },
  categoryText: {
    fontSize: 12,
    color: COLORS.text,
    fontWeight: "500",
  },
  categorySelectedText: {
    color: COLORS.white,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingBottom: 130,
    paddingTop: 5,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 9,
    marginBottom: 11,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  orangeBar: {
    width: 4,
    height: 19,
    borderRadius: 4,
    backgroundColor: COLORS.orange,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.black,
  },
  moreText: {
    fontSize: 11,
    color: COLORS.subText,
  },
  meetingCard: {
    minHeight: 103,
    flexDirection: "row",
    alignItems: "flex-start",
    paddingTop: 3,
    paddingBottom: 10,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  lastMeetingCard: {
    marginBottom: 0,
  },
  meetingImage: {
    width: 76,
    height: 76,
    borderRadius: 11,
    backgroundColor: COLORS.gray,
  },
  meetingInfo: {
    flex: 1,
    marginLeft: 16,
    paddingTop: 5,
  },
  meetingTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.black,
  },
  meetingDate: {
    fontSize: 11,
    color: COLORS.subText,
    marginTop: 8,
  },
  meetingMeta: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  meetingMetaText: {
    fontSize: 11,
    color: COLORS.text,
  },
  metaDot: {
    marginHorizontal: 8,
    color: COLORS.text,
  },
  tag: {
    position: "absolute",
    right: 0,
    bottom: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    backgroundColor: "#FFF0EA",
  },
  tagText: {
    fontSize: 10,
    color: COLORS.orange,
    fontWeight: "600",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 35,
  },
  emptyText: {
    fontSize: 12,
    color: COLORS.subText,
  },
  followingSection: {
    marginTop: 7,
  },
  followingCard: {
    minHeight: 75,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: COLORS.peach,
  },
  profileCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFD0B8",
    justifyContent: "center",
    alignItems: "center",
  },
  profileEmoji: {
    fontSize: 22,
  },
  followingInfo: {
    flex: 1,
    marginLeft: 12,
  },
  followingTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.black,
  },
  followingDescription: {
    fontSize: 10,
    color: COLORS.text,
    marginTop: 7,
  },
  floatingButton: {
    position: "absolute",
    right: 29,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.black,
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
  },
  bottomNavigation: {
    position: "absolute",
    left: 24,
    right: 24,
    height: 64,
    backgroundColor: COLORS.black,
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
    backgroundColor: COLORS.white,
  },
});
