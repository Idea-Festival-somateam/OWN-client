import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  StatusBar,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Svg, Path } from "react-native-svg";

const COLORS = {
  black: "#111111",
  white: "#FFFFFF",
  gray: "#F5F6F8",
  text: "#555B66",
  subText: "#969DA8",
  border: "#EAECEF",
};

const sports = ["전체", "러닝", "농구", "배드민턴", "자전거", "축구", "테니스"];
const dates = ["오늘", "이번 주", "주말"];
const statuses = ["모집 중", "모두"];

export default function SearchFilter() {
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
  const [date, setDate] = useState(params.date || "이번 주");
  const [status, setStatus] = useState(params.status || "모집 중");

  const resetFilters = () => {
    setCategory("전체");
    setDate("이번 주");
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
    router.replace({
      pathname: "/explore",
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
            style={[styles.optionButton, active && styles.optionSelected]}
          >
            <Text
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
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 12, paddingBottom: 125 },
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

        <View style={styles.regionSection}>
          <Text style={styles.sectionTitle}>활동 지역</Text>
          <Text style={styles.regionText}>광주 서구 치평동</Text>

          <Pressable style={styles.moreButton} onPress={openDetailFilter}>
            <Text style={styles.moreText}>수준 · 정렬 조건 더 보기</Text>
            <Text style={styles.moreArrow}>›</Text>
          </Pressable>
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottomArea,
          { paddingBottom: Math.max(insets.bottom, 16) },
        ]}
      >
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
    paddingHorizontal: 32,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 35,
  },
  resetText: {
    fontSize: 14,
    color: COLORS.subText,
  },
  title: {
    fontSize: 29,
    fontWeight: "800",
    color: COLORS.black,
    marginTop: 7,
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.subText,
    marginTop: 12,
  },
  section: {
    marginTop: 66,
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: COLORS.black,
    marginBottom: 27,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  wrapRow: {
    flexWrap: "wrap",
    rowGap: 14,
  },
  optionButton: {
    minWidth: 82,
    height: 43,
    paddingHorizontal: 20,
    borderRadius: 25,
    backgroundColor: COLORS.gray,
    alignItems: "center",
    justifyContent: "center",
  },
  optionSelected: {
    backgroundColor: COLORS.black,
  },
  optionText: {
    fontSize: 14,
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
  regionSection: {
    marginTop: 48,
  },
  regionText: {
    fontSize: 15,
    color: COLORS.subText,
    marginTop: -4,
  },
  moreButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginTop: 20,
    gap: 8,
  },
  moreText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.subText,
  },
  moreArrow: {
    fontSize: 19,
    color: COLORS.text,
  },
  bottomArea: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 32,
    paddingTop: 12,
    backgroundColor: COLORS.white,
  },
  applyButton: {
    height: 59,
    borderRadius: 18,
    backgroundColor: COLORS.black,
    alignItems: "center",
    justifyContent: "center",
  },
  applyText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "700",
  },
});
