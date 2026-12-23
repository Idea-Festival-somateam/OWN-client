import { useClock } from "@/api/useClock";
import { useSports } from "@/api/usePosts";
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  StatusBar,
  Keyboard,
  TouchableWithoutFeedback,
  Modal,
  Animated,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import SearchIcon from "../../../image/search Icon.svg";
import HomeIcon from "../../../image/Icon home.svg";
import SearchTabIcon from "../../../image/Icon search.svg";
import MapIcon from "../../../image/Icon map.svg";
import ChatIcon from "../../../image/Icon chat.svg";
import UserIcon from "../../../image/Icon user.svg";
import MateBlue from "../../../image/mate blue.svg";

import { MyLocation } from "@/components/MyLocation";
import { isNetworkError } from "@/api/client";
import { ListStatus } from "@/components/ListStatus";
import { NetworkErrorBar } from "@/components/NetworkErrorBar";
import { PostThumbnail } from "@/components/PostThumbnail";
import { usePosts } from "@/hooks/usePosts";
import {
  closedLabel,
  dateRange,
  formatStart,
  levelCodeOf,
  membersLabel,
  sportCodeOf,
  sportLabel,
} from "@/utils/post";

const COLORS = {
  black: "#111111",
  white: "#FFFFFF",
  gray: "#F5F6F8",
  text: "#555B66",
  subText: "#969DA8",
  border: "#EAECEF",
};

// 제목과 그 아래 여백. 목록을 내리면 이만큼 접혀서 검색창과 필터가 위로 올라간다.
const TITLE_HEIGHT = 74;

const SORTS = {
  최신순: "LATEST",
  "마감 임박순": "DEADLINE_SOON",
} as const;

export default function Explore() {
  const options = useSports().data;
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [scrollY] = useState(() => new Animated.Value(0));

  const titleHeight = scrollY.interpolate({
    inputRange: [0, TITLE_HEIGHT],
    outputRange: [TITLE_HEIGHT, 0],
    extrapolate: "clamp",
  });

  const titleOpacity = scrollY.interpolate({
    inputRange: [0, 35],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  const titleTranslateY = scrollY.interpolate({
    inputRange: [0, 55],
    outputRange: [0, -12],
    extrapolate: "clamp",
  });

  const params = useLocalSearchParams<{
    category?: string;
    date?: string;
    status?: string;
    level?: string;
    sort?: string;
    search?: string;
  }>();

  const selectedCategory = params.category || "전체";
  const selectedDate = params.date || "전체";
  const selectedStatus = params.status || "모집 중";
  const selectedLevel = params.level || "누구나";
  const selectedSort = params.sort || "최신순";
  const searchText = params.search || "";
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [loginModalVisible, setLoginModalVisible] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => {
      setKeyboardVisible(true);
    });

    const hide = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardVisible(false);
    });

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // 글자를 칠 때마다 부르지 않고, 잠깐 멈췄을 때 한 번만 검색한다.
  const [query, setQuery] = useState(searchText.trim());
  useEffect(() => {
    const timer = setTimeout(() => setQuery(searchText.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  const now = useClock();
  const meetings = usePosts({
    q: query || undefined,
    sport:
      options?.find((item) => item.name === selectedCategory)?.code ??
      sportCodeOf(selectedCategory),
    level: levelCodeOf(selectedLevel),
    status: selectedStatus === "모두" ? "ALL" : "OPEN",
    sort: SORTS[selectedSort as keyof typeof SORTS] ?? "LATEST",
    ...dateRange(selectedDate, now),
  });

  // 서버에 닿지 못했으면 아래에 연결 오류 안내를 띄운다. 재시도는 지금 조건 그대로 다시 받는다.
  const offline = isNetworkError(meetings.error);
  const retrying = meetings.isFetching;
  const retryList = () => meetings.refetch();

  // 목록이 사라지면 스크롤 위치도 초기화되므로, 접힌 제목을 다시 펼친다.
  const hasPosts = meetings.posts.length > 0;
  useEffect(() => {
    if (!hasPosts) scrollY.setValue(0);
  }, [hasPosts, scrollY]);

  // 목록과 함께 스크롤된다.
  const listHeader = (
    <View style={[styles.listHeader, !hasPosts && styles.listHeaderAlone]}>
      <Text style={styles.listTitle}>모임 {meetings.total}개</Text>
    </View>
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

  const handleMeetingPress = (postId: number) => {
    Keyboard.dismiss();
    router.push(`/unUser/meetings/${postId}` as const);
  };

  const navigate = (page: string) => {
    Keyboard.dismiss();

    if (page === "home") {
      router.replace("/unUser/home" as any);
      return;
    }

    if (page === "explore") {
      router.replace("/unUser/explore" as any);
      return;
    }

    if (page === "map") {
      router.push("/map");
      return;
    }

    setLoginModalVisible(true);
  };

  const goToLogin = () => {
    setLoginModalVisible(false);
    router.push("/login" as any);
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={styles.screen}>
        <StatusBar barStyle="dark-content" />

        <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
          <Animated.View
            style={{
              height: titleHeight,
              opacity: titleOpacity,
              transform: [{ translateY: titleTranslateY }],
              overflow: "hidden",
            }}
          >
            <Text style={styles.title}>모임 찾아보기</Text>

            <Text style={styles.subtitle}>
              운동 종류와 일정으로 딱 맞는 모임을 찾아요.
            </Text>
          </Animated.View>

          <View style={styles.searchBox}>
            <SearchIcon width={19} height={19} />

            <TextInput
              style={styles.searchInput}
              placeholder="운동명, 모임 이름 검색"
              placeholderTextColor="#A2A8B1"
              value={searchText}
              onChangeText={(search) => router.setParams({ search })}
              keyboardType="default"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              onSubmitEditing={Keyboard.dismiss}
            />
          </View>

          <View style={styles.categoryRow}>
            <View style={[styles.categoryButton, styles.categorySelected]}>
              <Text style={[styles.categoryText, styles.categorySelectedText]}>
                {selectedCategory}
              </Text>
            </View>
          </View>

          <View style={styles.filterRow}>
            <MyLocation
              style={styles.locationButton}
              textStyle={styles.locationText}
              icon={<Text style={styles.locationIcon}>⌖</Text>}
            />

            <Pressable style={styles.conditionButton} onPress={openConditions}>
              <Text style={styles.conditionText}>조건 설정</Text>
              <Text style={styles.conditionArrow}>›</Text>
            </Pressable>
          </View>
        </View>

        {/* 불러오지 못했을 때 '모임 0개'를 보이면 결과가 없는 것처럼 읽힌다 */}
        {!hasPosts && !meetings.isError && listHeader}

        {hasPosts ? (
          <Animated.FlatList
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={Animated.event(
              [
                {
                  nativeEvent: {
                    contentOffset: { y: scrollY },
                  },
                },
              ],
              { useNativeDriver: false },
            )}
            scrollEventThrottle={16}
            data={meetings.posts}
            ListHeaderComponent={listHeader}
            keyExtractor={(meeting) => String(meeting.postId)}
            onEndReached={() => {
              if (meetings.hasNextPage && !meetings.isFetchingNextPage)
                meetings.fetchNextPage();
            }}
            renderItem={({ item: meeting }) => (
              <Pressable
                style={styles.meetingCard}
                onPress={() => handleMeetingPress(meeting.postId)}
              >
                <PostThumbnail post={meeting} style={styles.meetingImage} />

                <View style={styles.meetingInfo}>
                  <Text style={styles.meetingTitle} numberOfLines={1}>
                    {meeting.title}
                  </Text>

                  <Text style={styles.meetingDate} numberOfLines={1}>
                    {formatStart(meeting.startAt)} · {meeting.place}
                  </Text>

                  <View style={styles.meetingMeta}>
                    <Text style={styles.meetingMetaText}>
                      {sportLabel(meeting.sport, meeting.sportOther)}
                    </Text>

                    <Text style={styles.metaDot}>·</Text>

                    <Text style={styles.meetingMetaText}>
                      {membersLabel(meeting)}
                    </Text>
                    {closedLabel(meeting.status) && (
                      <>
                        <Text style={styles.metaDot}>·</Text>
                        <Text style={styles.meetingMetaText}>
                          {closedLabel(meeting.status)}
                        </Text>
                      </>
                    )}
                  </View>
                </View>
              </Pressable>
            )}
            ListFooterComponent={
              <>
                <Text style={styles.guideText}>
                  좋아하는 운동을 선택하면 모임을 더 쉽게 찾을 수 있어요.
                </Text>

                <View style={{ height: 100 }} />
              </>
            }
          />
        ) : meetings.isPending || meetings.isError ? (
          <ListStatus
            loading={meetings.isPending}
            error={meetings.error}
            emptyText=""
            onRetry={meetings.refetch}
            networkErrorBar
          />
        ) : (
          <View style={styles.emptyState}>
            <MateBlue width={190} height={210} />

            <Text style={styles.emptyTitle}>조건에 맞는 모임이 없어요.</Text>

            <Text style={styles.emptyDescription}>
              필터를 바꾸거나 새로운 모임을 만들어보세요.
            </Text>
          </View>
        )}

        {!keyboardVisible && offline && (
          <NetworkErrorBar
            onRetry={retryList}
            retrying={retrying}
            style={{ bottom: Math.max(insets.bottom, 6) + 72 }}
          />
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

        <Modal
          visible={loginModalVisible}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setLoginModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Pressable
                style={styles.closeButton}
                onPress={() => setLoginModalVisible(false)}
              >
                <Text style={styles.closeText}>×</Text>
              </Pressable>

              <Text style={styles.modalTitle}>로그인이 필요한 서비스예요.</Text>

              <Text style={styles.modalDescription}>
                로그인하고 OWN의 다양한 기능을 이용해 보세요.
              </Text>

              <Pressable style={styles.loginButton} onPress={goToLogin}>
                <Text style={styles.loginButtonText}>로그인하기</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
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
    height: 48,
    borderRadius: 15,
    backgroundColor: COLORS.gray,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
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
    marginTop: 12,
    marginBottom: 10,
  },
  categoryButton: {
    height: 34,
    minWidth: 64,
    paddingHorizontal: 15,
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
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  locationButton: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  locationIcon: {
    fontSize: 17,
    color: COLORS.subText,
  },
  locationText: {
    flexShrink: 1,
    fontSize: 13,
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
    height: 40,
    justifyContent: "center",
  },
  listHeaderAlone: {
    paddingHorizontal: 28,
  },
  listTitle: {
    fontSize: 15,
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
    minHeight: 96,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  meetingImage: {
    width: 69,
    height: 69,
    borderRadius: 11,
    backgroundColor: COLORS.gray,
  },
  meetingInfo: {
    flex: 1,
    marginLeft: 14,
  },
  meetingTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.black,
  },
  meetingDate: {
    fontSize: 12,
    color: COLORS.subText,
    marginTop: 7,
  },
  meetingMeta: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
  },
  meetingMetaText: {
    fontSize: 12,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 28,
  },
  modalContent: {
    width: "100%",
    backgroundColor: COLORS.white,
    borderRadius: 22,
    paddingHorizontal: 24,
    paddingTop: 42,
    paddingBottom: 24,
    alignItems: "center",
  },
  closeButton: {
    position: "absolute",
    top: 12,
    right: 16,
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  closeText: {
    fontSize: 29,
    color: COLORS.subText,
    fontWeight: "300",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.black,
    textAlign: "center",
  },
  modalDescription: {
    fontSize: 13,
    color: COLORS.subText,
    textAlign: "center",
    marginTop: 12,
    lineHeight: 20,
  },
  loginButton: {
    width: "100%",
    height: 52,
    backgroundColor: COLORS.black,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
  },
  loginButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "700",
  },
});
