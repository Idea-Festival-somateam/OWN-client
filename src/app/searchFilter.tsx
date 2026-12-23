import { useSports } from "@/api/usePosts";
import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  StatusBar,
  useWindowDimensions,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Svg, Path } from "react-native-svg";

import { useSession } from "@/stores/session";

const SIDE = 32;
const SPORT_GAP = 8;

const COLORS = {
  black: "#111111",
  white: "#FFFFFF",
  gray: "#F5F6F8",
  text: "#555B66",
  subText: "#969DA8",
  border: "#EAECEF",
};

const fallbackSports = [
  "전체",
  "러닝",
  "농구",
  "배드민턴",
  "자전거",
  "축구",
  "테니스",
];
const dates = ["전체", "오늘", "이번 주", "주말"];
const statuses = ["모집 중", "모두"];

export default function SearchFilter() {
  const options = useSports().data;
  const sports = options?.length
    ? ["전체", ...options.map((item) => item.name)]
    : fallbackSports;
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

  const [category, setCategory] = useState(params.category || "전체");
  const [date, setDate] = useState(params.date || "전체");
  const [status, setStatus] = useState(params.status || "모집 중");
  // 종목은 한 줄에 네 개씩 놓는다.
  const { width } = useWindowDimensions();
  const sportWidth = Math.floor((width - SIDE * 2 - SPORT_GAP * 3) / 4);

  const resetFilters = () => {
    setCategory("전체");
    setDate("전체");
    setStatus("모집 중");
  };

  const openDetailFilter = () => {
    router.push({
      pathname: "/searchDetailFilter",
      params: {
        category,
        date,
        status,
        level: params.level || "누구나",
        sort: params.sort || "최신순",
        search: params.search || "",
      },
    } as any);
  };

  const applyFilters = () => {
    // 들어올 때 있던 탐색 화면까지 닫으며 조건을 넘긴다. replace로 새 탐색을 쌓으면
    // 뒤로 갈 때 필터 화면이 다시 나온다. 탐색이 스택에 없으면 지금 화면을 바꾼다.
    router.dismissTo({
      pathname: loggedIn ? "/explore" : "/unUser/explore",
      params: {
        category,
        date,
        status,
        level: params.level || "누구나",
        sort: params.sort || "최신순",
        search: params.search || "",
      },
    } as any);
  };

  const renderOptions = (
    options: string[],
    selected: string,
    onSelect: (value: string) => void,
    wrap = false,
  ) => (
    <View style={[styles.optionRow, wrap && styles.wrapRow]}>
      {options.map((option) => {
        const active = selected === option;

        return (
          <Pressable
            key={option}
            onPress={() => onSelect(option)}
            style={[
              styles.optionButton,
              wrap && [styles.sportButton, { width: sportWidth }],
              active && styles.optionSelected,
            ]}
          >
            <Text
              numberOfLines={1}
              style={[styles.optionText, active && styles.optionSelectedText]}
            >
              {option}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + 6,
            paddingBottom: 12,
          },
        ]}
      >
        <View style={styles.topRow}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Svg width={24} height={24} viewBox="0 0 24 24">
              <Path
                d="M15 18L9 12L15 6"
                stroke={COLORS.black}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </Svg>
          </Pressable>

          <Pressable onPress={resetFilters}>
            <Text style={styles.resetText}>초기화</Text>
          </Pressable>
        </View>

        <Text style={styles.title}>검색 조건 설정</Text>
        <Text style={styles.subtitle}>원하는 모임을 더 쉽게 찾아보세요.</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>운동 종목</Text>
          {renderOptions(sports, category, setCategory, true)}
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>운동 날짜</Text>
          {renderOptions(dates, date, setDate)}
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>모집 상태</Text>
          {renderOptions(statuses, status, setStatus)}
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottomArea,
          { paddingBottom: Math.max(insets.bottom, 12) },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          style={styles.moreButton}
          onPress={openDetailFilter}
        >
          <Text style={styles.moreText}>수준 · 정렬 조건 더 보기</Text>
          <Text style={styles.moreArrow}>›</Text>
        </Pressable>
        <Pressable style={styles.applyButton} onPress={applyFilters}>
          <Text style={styles.applyText}>조건 적용하기</Text>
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
  content: {
    flexGrow: 1,
    paddingHorizontal: SIDE,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 30,
  },
  resetText: {
    fontSize: 13,
    color: COLORS.subText,
  },
  title: {
    fontSize: 27,
    fontWeight: "800",
    color: COLORS.black,
    marginTop: 5,
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.subText,
    marginTop: 5,
  },
  section: {
    marginTop: 22,
    marginBottom: 17,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: COLORS.black,
    marginBottom: 11,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  wrapRow: {
    flexWrap: "wrap",
    justifyContent: "flex-start",
    columnGap: SPORT_GAP,
    rowGap: 8,
  },
  optionButton: {
    minWidth: 72,
    height: 38,
    paddingHorizontal: 16,
    borderRadius: 25,
    backgroundColor: COLORS.gray,
    alignItems: "center",
    justifyContent: "center",
  },
  sportButton: {
    minWidth: 0,
    paddingHorizontal: 4,
  },
  optionSelected: {
    backgroundColor: COLORS.black,
  },
  optionText: {
    fontSize: 13,
    color: COLORS.black,
    fontWeight: "500",
  },
  optionSelectedText: {
    color: COLORS.white,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  moreButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    minHeight: 36,
    marginBottom: 8,
    paddingVertical: 4,
    paddingRight: 12,
    gap: 8,
  },
  moreText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.subText,
  },
  moreArrow: {
    fontSize: 18,
    color: COLORS.text,
  },
  bottomArea: {
    paddingHorizontal: SIDE,
    paddingTop: 8,
    backgroundColor: COLORS.white,
  },
  applyButton: {
    height: 56,
    borderRadius: 18,
    backgroundColor: COLORS.black,
    alignItems: "center",
    justifyContent: "center",
  },
  applyText: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: "700",
  },
});
