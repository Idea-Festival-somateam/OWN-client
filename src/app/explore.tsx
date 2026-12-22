import { useSession } from "@/stores/session";
import { useClock } from "@/api/useClock";
import { usePosts } from "@/api/usePosts";
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  StatusBar,
  Keyboard,
  TouchableWithoutFeedback,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import SearchIcon from "../../image/search Icon.svg";
import HomeIcon from "../../image/Icon home.svg";
import SearchTabIcon from "../../image/Icon search.svg";
import MapIcon from "../../image/Icon map.svg";
import ChatIcon from "../../image/Icon chat.svg";
import UserIcon from "../../image/Icon user.svg";
import MateBlue from "../../image/mate blue.svg";

const COLORS = {
  black: "#111111",
  white: "#FFFFFF",
  gray: "#F5F6F8",
  text: "#555B66",
  subText: "#969DA8",
  border: "#EAECEF",
};

export default function Explore() {
  const clock = useClock();
  const loggedIn = useSession((s) => s.isLoggedIn);
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const params = useLocalSearchParams<{
    category?: string;
    date?: string;
    status?: string;
    level?: string;
    sort?: string;
    search?: string;
  }>();

  const selectedCategory = params.category || "전체",
    selectedDate = params.date || "이번 주",
    selectedStatus = params.status || "모집 중",
    selectedLevel = params.level || "전체",
    selectedSort = params.sort || "최신순";
  const [searchText, setSearchText] = useState(params.search || "");
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () =>
      setKeyboardVisible(true),
    );
    const hide = Keyboard.addListener("keyboardDidHide", () =>
      setKeyboardVisible(false),
    );

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const now = new Date(clock + 9 * 3600000);
  const day = (offset: number) =>
    new Date(now.getTime() + offset * 86400000).toISOString().slice(0, 10);
  const sunday = (7 - now.getUTCDay()) % 7;
  const { feed, categories, filteredMeetings } = usePosts(
    searchText,
    selectedCategory,
    {
      dateFrom:
        selectedDate === "전체"
          ? undefined
          : day(selectedDate === "주말" ? Math.max(0, sunday - 1) : 0),
      dateTo:
        selectedDate === "전체"
          ? undefined
          : day(selectedDate === "오늘" ? 0 : sunday),
      status: selectedStatus === "모두" ? "ALL" : "OPEN",
      level: (
        { 초급: "BEGINNER", 중급: "INTERMEDIATE", 상급: "ADVANCED" } as Record<
          string,
          string
        >
      )[selectedLevel],
      sort: selectedSort === "마감 임박순" ? "DEADLINE_SOON" : "LATEST",
    },
  );
  const openConditions = () => {
    Keyboard.dismiss();

    router.push({
      pathname: "/searchFilter",
      params: {
        category: selectedCategory,
        date: selectedDate,
        status: selectedStatus,
        level: selectedLevel,
        sort: selectedSort,
        search: searchText,
      },
    } as any);
  };

  const handleMeetingPress = (id: string) => {
    Keyboard.dismiss();
    router.push(`${loggedIn ? "" : "/unUser"}/meetings/${id}` as any);
  };

  const navigate = (page: string) => {
    if (!loggedIn && page === "home") {
      router.replace("/unUser/home");
      return;
    }
    Keyboard.dismiss();

    if (page === "explore") {
      router.replace("/explore" as any);
    } else {
      router.push(`/${page}` as any);
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={styles.screen}>
        <StatusBar barStyle="dark-content" />

        <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
          <Text style={styles.title}>모임 찾아보기</Text>
          <Text style={styles.subtitle}>
            운동 종류와 일정으로 딱 맞는 모임을 찾아요.
          </Text>

          <View style={styles.searchBox}>
            <SearchIcon width={19} height={19} />

            <TextInput
              style={styles.searchInput}
              placeholder="운동명, 지역, 모임 이름 검색"
              placeholderTextColor="#A2A8B1"
              value={searchText}
              onChangeText={setSearchText}
              keyboardType="default"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              onSubmitEditing={Keyboard.dismiss}
            />
          </View>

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
                  onPress={() => {
                    Keyboard.dismiss();
                    router.setParams({ category });
                  }}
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

          <View style={styles.filterRow}>
            <Pressable style={styles.locationButton} onPress={Keyboard.dismiss}>
              <Text style={styles.locationIcon}>⌖</Text>
              <Text style={styles.locationText}>광주 전체</Text>
              <Text style={styles.locationArrow}></Text>
            </Pressable>

            <Pressable style={styles.conditionButton} onPress={openConditions}>
              <Text style={styles.conditionText}>조건 설정</Text>
              <Text style={styles.conditionArrow}>›</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>
            모임 {feed.data?.pages[0]?.totalElements ?? 0}개
          </Text>
        </View>

        {filteredMeetings.length > 0 ? (
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {filteredMeetings.map((meeting) => (
              <Pressable
                key={meeting.id}
                style={styles.meetingCard}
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
                    <Text style={styles.meetingMetaText}>
                      {meeting.category}
                    </Text>
                    <Text style={styles.metaDot}>·</Text>
                    <Text style={styles.meetingMetaText}>
                      {meeting.members}
                    </Text>
                  </View>
                </View>
              </Pressable>
            ))}

            <Text style={styles.guideText}>
              {feed.hasNextPage && (
                <Text
                  disabled={feed.isFetching}
                  onPress={() => feed.fetchNextPage()}
                >
                  더 보기
                </Text>
              )}
            </Text>
            <View style={{ height: 100 }} />
          </ScrollView>
        ) : (
          <View style={styles.emptyState}>
            <MateBlue width={190} height={210} />

            <Text style={styles.emptyTitle}>
              {feed.isFetching
                ? "불러오는 중이에요."
                : feed.isError
                  ? "모임을 불러오지 못했어요."
                  : "조건에 맞는 모임이 없어요."}
            </Text>

            <Text style={styles.emptyDescription}>
              필터를 바꾸거나 새로운 모임을 만들어보세요.
            </Text>
          </View>
        )}

        {!keyboardVisible && (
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
                  {index === 1 && <View style={styles.activeDot} />}
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </TouchableWithoutFeedback>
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
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.black,
    letterSpacing: -0.7,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.subText,
    marginTop: 9,
  },
  searchBox: {
    height: 60,
    borderRadius: 17,
    backgroundColor: COLORS.gray,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    marginTop: 31,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    color: COLORS.black,
  },
  categoryRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 20,
    marginBottom: 12,
  },
  categoryButton: {
    height: 42,
    minWidth: 75,
    paddingHorizontal: 17,
    borderRadius: 24,
    backgroundColor: COLORS.gray,
    alignItems: "center",
    justifyContent: "center",
  },
  categorySelected: {
    backgroundColor: COLORS.black,
  },
  categoryText: {
    fontSize: 13,
    color: COLORS.text,
    fontWeight: "500",
  },
  categorySelectedText: {
    color: COLORS.white,
  },
  filterRow: {
    height: 62,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  locationButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  locationIcon: {
    fontSize: 17,
    color: COLORS.subText,
  },
  locationText: {
    fontSize: 13,
    color: COLORS.text,
  },
  locationArrow: {
    fontSize: 12,
    color: COLORS.text,
  },
  conditionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  conditionText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.black,
  },
  conditionArrow: {
    fontSize: 25,
    color: COLORS.subText,
  },
  listHeader: {
    paddingHorizontal: 28,
    height: 66,
    justifyContent: "center",
  },
  listTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: COLORS.black,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 28,
    paddingBottom: 100,
  },
  meetingCard: {
    minHeight: 141,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  meetingImage: {
    width: 98,
    height: 98,
    borderRadius: 13,
    backgroundColor: COLORS.gray,
  },
  meetingInfo: {
    flex: 1,
    marginLeft: 17,
  },
  meetingTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.black,
  },
  meetingDate: {
    fontSize: 13,
    color: COLORS.subText,
    marginTop: 12,
  },
  meetingMeta: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 11,
  },
  meetingMetaText: {
    fontSize: 13,
    color: COLORS.text,
  },
  metaDot: {
    marginHorizontal: 10,
    color: COLORS.text,
  },
  guideText: {
    fontSize: 11,
    color: COLORS.subText,
    marginTop: 27,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingBottom: 65,
  },
  emptyTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: COLORS.black,
    marginTop: 18,
  },
  emptyDescription: {
    fontSize: 14,
    color: COLORS.subText,
    marginTop: 17,
    textAlign: "center",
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
