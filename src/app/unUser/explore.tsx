import React, { useEffect, useMemo, useRef, useState } from "react";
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

const COLORS = {
  black: "#111111",
  white: "#FFFFFF",
  gray: "#F5F6F8",
  text: "#555B66",
  subText: "#969DA8",
  border: "#EAECEF",
};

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

  const scrollY = useRef(new Animated.Value(0)).current;

  const titleHeight = scrollY.interpolate({
    inputRange: [0, 68],
    outputRange: [68, 0],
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
    date?: string;
    status?: string;
    level?: string;
    sort?: string;
    search?: string;
  }>();

  const [selectedDate, setSelectedDate] = useState(params.date || "이번 주");
  const [selectedStatus, setSelectedStatus] = useState(
    params.status || "모집 중",
  );
  const [selectedLevel, setSelectedLevel] = useState(params.level || "전체");
  const [selectedSort, setSelectedSort] = useState(params.sort || "가까운 순");
  const [searchText, setSearchText] = useState(params.search || "");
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

  useEffect(() => {
    if (params.date) setSelectedDate(params.date);
    if (params.status) setSelectedStatus(params.status);
    if (params.level) setSelectedLevel(params.level);
    if (params.sort) setSelectedSort(params.sort);
    if (params.search !== undefined) setSearchText(params.search);
  }, [params.date, params.status, params.level, params.sort, params.search]);

  const filteredMeetings = useMemo(() => {
    let result = meetings.filter((meeting) => {
      const searchTarget =
        `${meeting.title} ${meeting.category} ${meeting.date}`.toLowerCase();

      const matchesSearch = searchTarget.includes(
        searchText.trim().toLowerCase(),
      );

      const matchesDate =
        selectedDate === "전체" ||
        (selectedDate === "오늘" && meeting.date.startsWith("오늘")) ||
        (selectedDate === "주말" &&
          (meeting.date.startsWith("토요일") ||
            meeting.date.startsWith("일요일"))) ||
        selectedDate === "이번 주";

      return matchesSearch && matchesDate;
    });

    if (selectedSort === "가까운 순") {
      result.sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance));
    }

    return result;
  }, [selectedDate, selectedSort, searchText]);

  const openConditions = () => {
    Keyboard.dismiss();

    router.push({
      pathname: "/searchFilter",
      params: {
        category: "전체",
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
    router.push(`/unUser/meetings/${id}` as any);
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

          <View style={styles.categoryRow}>
            <View style={[styles.categoryButton, styles.categorySelected]}>
              <Text style={[styles.categoryText, styles.categorySelectedText]}>
                전체
              </Text>
            </View>
          </View>

          <View style={styles.filterRow}>
            <Pressable style={styles.locationButton} onPress={Keyboard.dismiss}>
              <Text style={styles.locationIcon}>⌖</Text>
              <Text style={styles.locationText}>광주 서구 치평동</Text>
            </Pressable>

            <Pressable style={styles.conditionButton} onPress={openConditions}>
              <Text style={styles.conditionText}>조건 설정</Text>
              <Text style={styles.conditionArrow}>›</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>
            근처 모임 {filteredMeetings.length}개
          </Text>
        </View>

        {filteredMeetings.length > 0 ? (
          <Animated.ScrollView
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
                    {meeting.date} · {meeting.distance}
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
              좋아하는 운동을 선택하면 모임을 더 쉽게 찾을 수 있어요.
            </Text>

            <View style={{ height: 100 }} />
          </Animated.ScrollView>
        ) : (
          <View style={styles.emptyState}>
            <MateBlue width={190} height={210} />

            <Text style={styles.emptyTitle}>조건에 맞는 모임이 없어요.</Text>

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
