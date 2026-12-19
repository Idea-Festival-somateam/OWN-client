import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Animated,
  StyleSheet,
  StatusBar,
  Keyboard,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import SearchIcon from "../../image/search Icon.svg";
import HomeIcon from "../../image/Icon home.svg";
import SearchTabIcon from "../../image/Icon search.svg";
import MapIcon from "../../image/Icon map.svg";
import ChatIcon from "../../image/Icon chat.svg";
import UserIcon from "../../image/Icon user.svg";

const COLORS = {
  black: "#111111",
  white: "#FFFFFF",
  gray: "#F5F6F8",
  text: "#555B66",
  subText: "#969DA8",
  border: "#EAECEF",
};

const categories = ["전체", "러닝", "농구", "배드민턴"];

const meetings = [
  {
    id: "1",
    title: "퇴근 후 가볍게 3km",
    date: "오늘 19:30",
    distance: "1.2km",
    category: "러닝",
    members: "3/6명",
  },
  {
    id: "2",
    title: "주말 아침 3대3 농구",
    date: "토요일 09:00",
    distance: "1.8km",
    category: "농구",
    members: "4/6명",
  },
  {
    id: "3",
    title: "초보끼리 배드민턴",
    date: "일요일 10:00",
    distance: "2.4km",
    category: "배드민턴",
    members: "2/4명",
  },
  {
    id: "4",
    title: "저녁 한강 러닝 모임",
    date: "오늘 20:00",
    distance: "1.5km",
    category: "러닝",
    members: "5/8명",
  },
  {
    id: "5",
    title: "농구 자유롭게 같이 해요",
    date: "토요일 14:00",
    distance: "2.1km",
    category: "농구",
    members: "3/6명",
  },
  {
    id: "6",
    title: "배드민턴 초보 환영!",
    date: "토요일 16:00",
    distance: "2.7km",
    category: "배드민턴",
    members: "3/4명",
  },
  {
    id: "7",
    title: "아침 상쾌하게 5km 러닝",
    date: "일요일 07:30",
    distance: "1.1km",
    category: "러닝",
    members: "4/8명",
  },
  {
    id: "8",
    title: "퇴근 후 농구 한 게임",
    date: "오늘 19:00",
    distance: "2.9km",
    category: "농구",
    members: "5/10명",
  },
  {
    id: "9",
    title: "주말 배드민턴 메이트 구해요",
    date: "일요일 13:00",
    distance: "1.9km",
    category: "배드민턴",
    members: "2/6명",
  },
  {
    id: "10",
    title: "함께 달리는 저녁 러닝",
    date: "금요일 20:30",
    distance: "2.3km",
    category: "러닝",
    members: "6/8명",
  },
  {
    id: "11",
    title: "초보 농구 연습 모임",
    date: "일요일 15:00",
    distance: "1.6km",
    category: "농구",
    members: "2/5명",
  },
  {
    id: "12",
    title: "가볍게 즐기는 배드민턴",
    date: "토요일 11:00",
    distance: "2.5km",
    category: "배드민턴",
    members: "3/6명",
  },
];

export default function Explore() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [selectedCategory, setSelectedCategory] = useState("전체");
  const [searchText, setSearchText] = useState("");
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const scrollY = useRef(new Animated.Value(0)).current;

  // 제목과 설명이 스크롤에 따라 사라지는 효과
  const titleHeight = scrollY.interpolate({
    inputRange: [0, 80],
    outputRange: [72, 0],
    extrapolate: "clamp",
  });

  const titleOpacity = scrollY.interpolate({
    inputRange: [0, 35, 80],
    outputRange: [1, 0.5, 0],
    extrapolate: "clamp",
  });

  const titleTranslate = scrollY.interpolate({
    inputRange: [0, 80],
    outputRange: [0, -12],
    extrapolate: "clamp",
  });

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

  // 검색 및 카테고리 필터
  const filteredMeetings = useMemo(() => {
    return meetings.filter((meeting) => {
      const matchesCategory =
        selectedCategory === "전체" || meeting.category === selectedCategory;

      const searchTarget = `${meeting.title} ${meeting.category} ${meeting.date}`;

      const matchesSearch = searchTarget
        .toLowerCase()
        .includes(searchText.trim().toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchText]);

  const handleMeetingPress = (id: string) => {
    router.push(`/meetings/${id}` as any);
  };

  const handleLocation = () => {
    Alert.alert("위치 설정", "거리 설정 기능은 추후 연결할 예정이에요.");
  };

  const handleDate = () => {
    Alert.alert("날짜 선택", "날짜 선택 기능은 추후 연결할 예정이에요.");
  };

  const handleSort = () => {
    Alert.alert("정렬", "가까운 순으로 표시하고 있어요.");
  };

  const navigate = (page: string) => {
    if (page === "explore") {
      router.replace("/explore" as any);
    } else {
      router.push(`/${page}` as any);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />

      {/* 고정 상단 영역 */}
      <View style={[styles.header, { paddingTop: insets.top + 5 }]}>
        {/* 스크롤에 따라 사라지는 제목 */}
        <Animated.View
          style={[
            styles.titleArea,
            {
              height: titleHeight,
              opacity: titleOpacity,
              transform: [{ translateY: titleTranslate }],
            },
          ]}
        >
          <Text style={styles.title}>모임 찾아보기</Text>

          <Text style={styles.subtitle}>
            운동 종류와 일정으로 딱 맞는 모임을 찾아요.
          </Text>
        </Animated.View>

        {/* 검색창 */}
        <View style={styles.searchBox}>
          <SearchIcon width={19} height={19} />

          <TextInput
            style={styles.searchInput}
            placeholder="운동명, 지역, 모임 이름 검색"
            placeholderTextColor="#A2A8B1"
            value={searchText}
            onChangeText={setSearchText}
            returnKeyType="search"
          />
        </View>

        {/* 카테고리 */}
        <View style={styles.categoryRow}>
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
        </View>

        {/* 위치 및 날짜 */}
        <View style={styles.filterRow}>
          <Pressable style={styles.filterButton} onPress={handleLocation}>
            <Text style={styles.filterIcon}>⌖</Text>
            <Text style={styles.filterText}>내 위치 3km</Text>
            <Text style={styles.arrow}>▾</Text>
          </Pressable>

          <Pressable style={styles.filterButton} onPress={handleDate}>
            <Text style={styles.calendarIcon}>▦</Text>
            <Text style={styles.filterText}>이번 주</Text>
            <Text style={styles.arrow}>▾</Text>
          </Pressable>
        </View>
      </View>

      {/* 근처 모임 제목 - 고정 */}
      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>
          근처 모임 {filteredMeetings.length}개
        </Text>

        <Pressable onPress={handleSort}>
          <Text style={styles.sortText}>가까운 순 ▾</Text>
        </Pressable>
      </View>

      {/* 모집글만 스크롤 */}
      <Animated.ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false },
        )}
        scrollEventThrottle={16}
      >
        {filteredMeetings.length > 0 ? (
          filteredMeetings.map((meeting) => (
            <Pressable
              key={meeting.id}
              style={styles.meetingCard}
              onPress={() => handleMeetingPress(meeting.id)}
            >
              {/* 사진은 추후 연결 */}
              <View style={styles.meetingImage} />

              <View style={styles.meetingInfo}>
                <Text style={styles.meetingTitle} numberOfLines={1}>
                  {meeting.title}
                </Text>

                <Text style={styles.meetingDate}>
                  {meeting.date} · {meeting.distance}
                </Text>

                <View style={styles.meetingMeta}>
                  <Text style={styles.meetingMetaText}>{meeting.category}</Text>

                  <Text style={styles.metaDot}>·</Text>

                  <Text style={styles.meetingMetaText}>{meeting.members}</Text>
                </View>
              </View>
            </Pressable>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>찾는 모임이 없어요.</Text>

            <Text style={styles.emptyDescription}>
              다른 운동이나 검색어를 입력해 보세요.
            </Text>
          </View>
        )}

        <Text style={styles.guideText}>
          좋아하는 운동을 선택하면 모임을 더 쉽게 찾을 수 있어요.
        </Text>

        <View style={{ height: 90 }} />
      </Animated.ScrollView>

      {/* 하단 내비게이션 */}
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
            { name: "chat", route: "chap", icon: ChatIcon },
            { name: "user", route: "my", icon: UserIcon },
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

  titleArea: {
    overflow: "hidden",
    justifyContent: "flex-start",
  },

  title: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.black,
    letterSpacing: -0.7,
  },

  subtitle: {
    fontSize: 12,
    color: COLORS.subText,
    marginTop: 7,
  },

  searchBox: {
    height: 53,
    borderRadius: 17,
    backgroundColor: COLORS.gray,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 17,
    marginTop: 9,
  },

  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 13,
    color: COLORS.black,
  },

  categoryRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
    marginBottom: 10,
  },

  categoryButton: {
    height: 38,
    minWidth: 70,
    paddingHorizontal: 16,
    borderRadius: 24,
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

  filterRow: {
    height: 43,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  filterIcon: {
    fontSize: 16,
    color: COLORS.subText,
  },

  calendarIcon: {
    fontSize: 15,
    color: COLORS.text,
  },

  filterText: {
    fontSize: 12,
    color: COLORS.text,
  },

  arrow: {
    fontSize: 13,
    color: COLORS.text,
  },

  listHeader: {
    paddingHorizontal: 28,
    height: 52,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  listTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.black,
  },

  sortText: {
    fontSize: 12,
    color: COLORS.subText,
  },

  scrollArea: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 28,
    paddingBottom: 90,
  },

  meetingCard: {
    height: 107,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  meetingImage: {
    width: 74,
    height: 74,
    borderRadius: 11,
    backgroundColor: COLORS.gray,
  },

  meetingInfo: {
    flex: 1,
    marginLeft: 17,
  },

  meetingTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.black,
  },

  meetingDate: {
    fontSize: 11,
    color: COLORS.subText,
    marginTop: 9,
  },

  meetingMeta: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 9,
  },

  meetingMetaText: {
    fontSize: 11,
    color: COLORS.text,
  },

  metaDot: {
    marginHorizontal: 9,
    color: COLORS.text,
  },

  emptyState: {
    minHeight: 220,
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
  },

  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
  },

  emptyDescription: {
    fontSize: 12,
    color: COLORS.subText,
  },

  guideText: {
    fontSize: 11,
    color: COLORS.subText,
    marginTop: 20,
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
