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

import { LEVELS } from "@/constants/options";
import { useRegions } from "@/hooks/useRegions";
import { useSession } from "@/stores/session";

const COLORS = {
  black: "#111111",
  white: "#FFFFFF",
  gray: "#F5F6F8",
  subText: "#969DA8",
  peach: "#FFF0EA",
};

const levels = ["누구나", ...LEVELS.map((level) => level.label)];
const sorts = ["최신순", "마감 임박순"];

export default function SearchDetailFilter() {
  const loggedIn = useSession((s) => s.isLoggedIn);
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const params = useLocalSearchParams<{
    category?: string;
    date?: string;
    status?: string;
    level?: string;
    sort?: string;
    region?: string;
    search?: string;
  }>();

  const [level, setLevel] = useState(params.level || "누구나");
  const [sort, setSort] = useState(params.sort || "최신순");
  const { labelOf } = useRegions();

  const resetFilters = () => {
    setLevel("누구나");
    setSort("최신순");
  };

  const applyFilters = () => {
    router.replace({
      pathname: loggedIn ? "/explore" : "/unUser/explore",
      params: {
        category: params.category || "전체",
        date: params.date || "전체",
        status: params.status || "모집 중",
        level,
        sort,
        region: params.region || "",
        search: params.search || "",
      },
    } as any);
  };

  const renderOptions = (
    options: string[],
    selected: string,
    onSelect: (value: string) => void,
  ) => (
    <View style={styles.optionRow}>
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
          {
            paddingTop: insets.top + 12,
            paddingBottom: 180,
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

        <Text style={styles.title}>검색 세부 조건</Text>
        <Text style={styles.subtitle}>조건을 조합해 맞는 모임을 찾아요.</Text>

        <View style={styles.levelSection}>
          <Text style={styles.sectionTitle}>운동 수준 (선택)</Text>
          {renderOptions(levels, level, setLevel)}
        </View>

        <View style={styles.sortSection}>
          <Text style={styles.sectionTitle}>정렬 기준</Text>
          {renderOptions(sorts, sort, setSort)}

          <Text style={styles.description}>
            가까운 순은 위치 정보 동의 시 선택할 수 있어요.
          </Text>
        </View>

        <View style={styles.regionSection}>
          <Text style={styles.sectionTitle}>활동 지역</Text>

          <Pressable style={styles.regionButton} onPress={() => router.back()}>
            <Text style={styles.regionText}>
              광주 {params.region ? labelOf(params.region) : "전체"}
            </Text>
            <Text style={styles.regionArrow}>▾</Text>
          </Pressable>

          <View style={styles.notice}>
            <Text style={styles.noticeText}>
              정확한 현재 위치는 다른 회원에게 공개하지 않아요.
            </Text>
          </View>
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottomArea,
          { paddingBottom: Math.max(insets.bottom, 16) },
        ]}
      >
        <Pressable style={styles.applyButton} onPress={applyFilters}>
          <Text style={styles.applyText}>검색 결과 보기</Text>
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
    paddingHorizontal: 20,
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
    fontSize: 25,
    fontWeight: "800",
    color: COLORS.black,
    marginTop: 20,
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.subText,
    marginTop: 15,
  },
  levelSection: {
    marginTop: 40,
  },
  sortSection: {
    marginTop: 40,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.black,
    marginBottom: 20,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  optionButton: {
    flex: 1,
    height: 36,
    paddingHorizontal: 8,
    borderRadius: 22,
    backgroundColor: COLORS.gray,
    alignItems: "center",
    justifyContent: "center",
  },
  optionSelected: {
    backgroundColor: COLORS.black,
  },
  optionText: {
    fontSize: 12,
    color: COLORS.black,
    fontWeight: "500",
  },
  optionSelectedText: {
    color: COLORS.white,
  },
  description: {
    fontSize: 12,
    color: COLORS.subText,
    marginTop: 20,
  },
  regionSection: {
    marginTop: 68,
  },
  regionButton: {
    height: 55,
    borderRadius: 16,
    backgroundColor: COLORS.gray,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  regionText: {
    fontSize: 14,
    color: COLORS.black,
  },
  regionArrow: {
    fontSize: 14,
    color: COLORS.black,
  },
  notice: {
    height: 63,
    backgroundColor: COLORS.peach,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 38,
    paddingHorizontal: 12,
  },
  noticeText: {
    fontSize: 12,
    color: COLORS.black,
    textAlign: "center",
  },
  bottomArea: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: COLORS.white,
  },
  applyButton: {
    height: 60,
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
