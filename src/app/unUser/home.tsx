import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  StatusBar,
  ScrollView,
  Keyboard,
  Modal,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Wordmark from "../../../image/wordmark.svg";
import SearchIcon from "../../../image/search Icon.svg";
import HomeIcon from "../../../image/Icon home.svg";
import SearchTabIcon from "../../../image/Icon search.svg";
import MapIcon from "../../../image/Icon map.svg";
import ChatIcon from "../../../image/Icon chat.svg";
import UserIcon from "../../../image/Icon user.svg";
import PinIcon from "../../../image/pin.svg";

import { useSports } from "@/api/usePosts";
import { isNetworkError } from "@/api/client";
import { ListStatus } from "@/components/ListStatus";
import { NetworkErrorBar } from "@/components/NetworkErrorBar";
import { MyLocation } from "@/components/MyLocation";
import { PostThumbnail } from "@/components/PostThumbnail";
import { usePosts } from "@/hooks/usePosts";
import {
  formatStart,
  isClosingSoon,
  membersLabel,
  sportLabel,
} from "@/utils/post";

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

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [searchText, setSearchText] = useState("");
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  useEffect(() => {
    const showSubscription = Keyboard.addListener("keyboardDidShow", () => {
      setKeyboardVisible(true);
    });

    const hideSubscription = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardVisible(false);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  // 비회원용 모집 상세 페이지
  const handleMeetingPress = (id: number) => {
    Keyboard.dismiss();
    router.push(`/unUser/meetings/${id}` as any);
  };

  // 탐색 페이지 이동
  const handleExplorePress = () => {
    Keyboard.dismiss();
    router.push("/unUser/explore" as any);
  };

  // 하단 메뉴 이동
  const navigate = (page: string) => {
    Keyboard.dismiss();

    if (page === "home") {
      router.replace("/unUser/home" as any);
    } else if (page === "explore") {
      router.push("/unUser/explore" as any);
    } else if (page === "map") {
      router.push("/map");
    } else {
      setShowLoginModal(true);
    }
  };

  const [selectedCategory, setSelectedCategory] = useState("전체");
  // 로그인 페이지 이동
  const handleLogin = () => {
    setShowLoginModal(false);
    router.push("/login" as any);
  };

  const sports = useSports().data ?? [];
  const categories = ["전체", ...sports.map((sport) => sport.name)];

  // 글자를 칠 때마다 부르지 않고, 잠깐 멈췄을 때 한 번만 검색한다.
  const [query, setQuery] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQuery(searchText.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchText]);
  const meetings = usePosts({
    q: query || undefined,
    sport: sports.find((sport) => sport.name === selectedCategory)?.code,
  });

  // 서버에 닿지 못했으면 아래에 연결 오류 안내를 띄운다. 재시도는 지금 조건 그대로 다시 받는다.
  const offline = isNetworkError(meetings.error);
  const retrying = meetings.isFetching;
  const retryList = () => meetings.refetch();

  // 검색창 외부 터치 시 키보드 닫기
  const dismissKeyboard = () => {
    if (keyboardVisible) {
      Keyboard.dismiss();
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />

      {/* 상단 영역 */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <View style={styles.topRow}>
          <Wordmark width={74} height={27} />
        </View>

        {/* 위치 */}
        <MyLocation
          style={styles.location}
          textStyle={styles.locationText}
          icon={<PinIcon width={13} height={13} />}
        />

        {/* 홈 소개 */}
        <Pressable style={styles.intro} onPress={dismissKeyboard}>
          <Text style={styles.mainTitle}>운동은 같이하면 더 즐거워요</Text>

          <Text style={styles.subtitle}>
            전국에서 모집 중인 모임을 찾아봐요.
          </Text>
        </Pressable>

        {/* 검색창 */}
        <View style={styles.searchBox}>
          <SearchIcon width={19} height={19} />

          <TextInput
            style={styles.searchInput}
            placeholder="러닝, 농구, 동네 검색"
            placeholderTextColor="#A2A8B1"
            value={searchText}
            onChangeText={setSearchText}
            returnKeyType="search"
            onSubmitEditing={Keyboard.dismiss}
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
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        onTouchStart={dismissKeyboard}
      >
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <View style={styles.orangeBar} />
            <Text style={styles.sectionTitle}>지금 참여할 수 있는 모임</Text>
          </View>

          <Pressable onPress={handleExplorePress}>
            <Text style={styles.moreText}>더 보기 ›</Text>
          </Pressable>
        </View>

        {/* 모집글 목록 */}
        {meetings.posts.length === 0 && (
          <ListStatus
            loading={meetings.isPending}
            error={meetings.error}
            emptyText={
              query ? "검색 결과가 없어요." : "아직 모집 중인 모임이 없어요."
            }
            onRetry={meetings.refetch}
            networkErrorBar
          />
        )}

        {meetings.posts.map((meeting, index) => (
          <Pressable
            key={meeting.postId}
            style={[
              styles.meetingCard,
              index === meetings.posts.length - 1 && styles.lastMeetingCard,
            ]}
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
              </View>
            </View>

            {isClosingSoon(meeting) && (
              <View style={styles.tag}>
                <Text style={styles.tagText}>마감 임박</Text>
              </View>
            )}
          </Pressable>
        ))}

        {meetings.hasNextPage && (
          <Text
            disabled={meetings.isFetching}
            onPress={() => meetings.fetchNextPage()}
          >
            모임 더 보기
          </Text>
        )}
      </ScrollView>

      {!keyboardVisible && offline && (
        <NetworkErrorBar
          onRetry={retryList}
          retrying={retrying}
          style={{ bottom: Math.max(insets.bottom, 6) + 72 }}
        />
      )}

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
      )}

      {/* 로그인 안내 모달 */}
      <Modal
        visible={showLoginModal}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowLoginModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            {/* 닫기 버튼 */}
            <Pressable
              style={styles.closeButton}
              onPress={() => setShowLoginModal(false)}
              hitSlop={10}
            >
              <Text style={styles.closeButtonText}>×</Text>
            </Pressable>

            {/* 안내 문구 */}
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>로그인이 필요해요</Text>

              <Text style={styles.modalDescription}>
                로그인 후 이용할 수 있어요.
              </Text>

              {/* 로그인 버튼 */}
              <Pressable style={styles.loginButton} onPress={handleLogin}>
                <Text style={styles.loginButtonText}>로그인 하기</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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

  // 로그인 모달
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },

  modalContainer: {
    width: "100%",
    backgroundColor: COLORS.white,
    borderRadius: 22,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 25,
  },

  closeButton: {
    alignSelf: "flex-end",
    width: 30,
    height: 30,
    justifyContent: "center",
    alignItems: "center",
  },

  closeButtonText: {
    fontSize: 29,
    lineHeight: 30,
    color: COLORS.subText,
    fontWeight: "300",
  },

  modalContent: {
    alignItems: "center",
    paddingTop: 8,
  },

  modalTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: COLORS.black,
  },

  modalDescription: {
    fontSize: 13,
    color: COLORS.text,
    marginTop: 10,
    marginBottom: 25,
  },

  loginButton: {
    width: "100%",
    height: 50,
    borderRadius: 16,
    backgroundColor: COLORS.black,
    justifyContent: "center",
    alignItems: "center",
  },

  loginButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "700",
  },
});
