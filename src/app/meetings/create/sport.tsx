import { getSports } from "@/api/meetings";
import { useMeetingPhoto } from "@/stores/meetingPhoto";
import type { SportOption } from "@/types/meeting";

import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SportSelectionScreen() {
  const router = useRouter();

  // 검색어 관리
  const [search, setSearch] = useState("");

  // 서버에서 받아온 운동 종목
  const [sports, setSports] = useState<SportOption[]>([]);

  // 선택한 운동 종목
  const [selectedSport, setSelectedSport] = useState<SportOption | null>(null);

  // '기타'를 골랐을 때 직접 적는 종목 이름 (2~20자)
  const [sportOther, setSportOther] = useState("");
  const isOther = selectedSport?.code === "OTHER";
  const isValid =
    !!selectedSport && (!isOther || sportOther.trim().length >= 2);

  // 기본 정보에서 "다른 운동 선택"으로 왔으면 1이다. 고른 뒤 적던 화면으로 돌아간다
  const { change } = useLocalSearchParams<{ change?: string }>();

  // 새로 만들기를 시작할 때 지난번에 고른 사진을 비운다
  const setPhoto = useMeetingPhoto((s) => s.setPhoto);
  useEffect(() => {
    if (!change) setPhoto(null);
  }, [change, setPhoto]);

  // 운동 종목 조회
  useEffect(() => {
    let mounted = true;

    const fetchSports = async () => {
      try {
        const data = await getSports();

        if (mounted) {
          setSports(data);
        }
      } catch (error) {
        console.error("운동 종목 조회 실패:", error);

        if (mounted) {
          Alert.alert(
            "조회 실패",
            "운동 종목을 불러오지 못했어요. 다시 시도해 주세요.",
          );
        }
      }
    };

    fetchSports();

    return () => {
      mounted = false;
    };
  }, []);

  // 검색 결과
  const filteredSports = sports.filter((sport) =>
    sport.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  // 선택 완료 버튼 클릭
  const handleComplete = () => {
    if (!selectedSport || !isValid) return;

    const basic = {
      pathname: "/meetings/create/basic",
      params: {
        sport: selectedSport.code,
        sportName: isOther ? sportOther.trim() : selectedSport.name,
        sportOther: isOther ? sportOther.trim() : "",
      },
    } as const;

    // dismissTo는 아래에 있는 화면을 그대로 살려서, 적어 둔 제목·지역·날짜가 남는다
    if (change) router.dismissTo(basic);
    else router.push(basic);
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* 뒤로 가기 버튼 */}
      <Pressable
        style={styles.backButton}
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/")
        }
        accessibilityLabel="뒤로 가기"
        accessibilityRole="button"
      >
        <Ionicons name="chevron-back" size={24} color="#222222" />
      </Pressable>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* 화면 제목 */}
        <Text style={styles.title}>운동 종목 선택</Text>

        <Text style={styles.description}>
          모임에서 함께할 운동을 하나 선택해 주세요.
        </Text>

        {/* 운동 종목 검색창 */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={20} color="#777777" />

          <TextInput
            style={styles.searchInput}
            placeholder="운동 종목 검색"
            placeholderTextColor="#777777"
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="default"
            returnKeyType="search"
            accessibilityLabel="운동 종목 검색"
          />

          {/* 검색어 삭제 버튼 */}
          {search.length > 0 && (
            <Pressable
              onPress={() => setSearch("")}
              style={styles.clearButton}
              accessibilityLabel="검색어 지우기"
              accessibilityRole="button"
            >
              <Ionicons name="close-circle" size={20} color="#777777" />
            </Pressable>
          )}
        </View>

        {/* 운동 종목 목록 */}
        <View style={styles.sportGrid}>
          {filteredSports.map((sport) => {
            const isSelected = selectedSport?.code === sport.code;

            return (
              <Pressable
                key={sport.code}
                accessibilityRole="button"
                accessibilityState={{
                  selected: isSelected,
                }}
                style={[styles.sportChip, isSelected && styles.selectedChip]}
                onPress={() => setSelectedSport(sport)}
              >
                <Text
                  style={[styles.sportText, isSelected && styles.selectedText]}
                >
                  {sport.name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* 검색 결과가 없는 경우 */}
        {filteredSports.length === 0 && (
          <Text style={styles.emptyText}>
            {sports.length === 0
              ? "운동 종목을 불러오는 중이거나 조회에 실패했어요."
              : "검색 결과가 없습니다."}
          </Text>
        )}

        {/* 기타 운동 입력 안내 */}
        <Text style={styles.guideText}>
          목록에 없는 운동은 ‘기타’를 선택해 주세요.
        </Text>

        {isOther && (
          <TextInput
            style={styles.otherInput}
            placeholder="운동 이름을 2~20자로 적어 주세요"
            placeholderTextColor="#777777"
            value={sportOther}
            onChangeText={setSportOther}
            maxLength={20}
            accessibilityLabel="기타 운동 이름"
          />
        )}
      </ScrollView>

      {/* 하단 선택 완료 버튼 */}
      <View style={styles.footer}>
        <Pressable
          disabled={!isValid}
          accessibilityRole="button"
          accessibilityState={{
            disabled: !isValid,
          }}
          onPress={handleComplete}
          style={[
            styles.completeButton,
            !isValid && styles.disabledButton,
          ]}
        >
          <Text
            style={[styles.completeText, !isValid && styles.disabledText]}
          >
            선택 완료
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

// 화면 스타일
const styles = StyleSheet.create({
  // 전체 화면
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  // 뒤로 가기 버튼
  backButton: {
    width: 44,
    height: 44,
    marginLeft: 16,
    justifyContent: "center",
    alignItems: "center",
  },

  // 화면 내부 여백
  content: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 24,
  },

  // 화면 제목
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#222222",
    marginBottom: 8,
  },

  // 제목 아래 설명
  description: {
    marginTop: 8,
    marginBottom: 14,
    fontSize: 14,
    lineHeight: 22,
    color: "#9b9b9b",
  },

  // 검색창
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    height: 48,
    borderWidth: 1,
    borderColor: "#DDDDDD",
    borderRadius: 8,
    paddingHorizontal: 12,
    marginTop: 24,
    marginBottom: 32,
    gap: 8,
  },

  // 검색 입력 영역
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#222222",
    paddingVertical: 0,
  },

  // 검색어 삭제 버튼
  clearButton: {
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
  },

  // 운동 종목 3열 배치
  sportGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 8,
    rowGap: 12,
  },

  // 기본 운동 종목 버튼
  sportChip: {
    width: "31.5%",
    minHeight: 44,
    borderRadius: 999,
    backgroundColor: "#F8F8F8",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },

  // 선택된 운동 종목 버튼
  selectedChip: {
    borderColor: "#141619",
    backgroundColor: "#141619",
  },

  // 기본 운동 종목 글자
  sportText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#333333",
    textAlign: "center",
  },

  // 선택된 운동 종목 글자
  selectedText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },

  // 검색 결과 없음
  emptyText: {
    textAlign: "center",
    color: "#777777",
    marginVertical: 32,
    fontSize: 14,
  },

  // 기타 운동 이름 입력
  otherInput: {
    height: 48,
    borderWidth: 1,
    borderColor: "#DDDDDD",
    borderRadius: 8,
    paddingHorizontal: 12,
    marginTop: 12,
    fontSize: 14,
    color: "#222222",
  },

  // 기타 운동 입력 안내 문구
  guideText: {
    marginTop: 50,
    fontSize: 13,
    lineHeight: 20,
    color: "#666666",
  },

  // 하단 버튼 영역
  footer: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 40,
    backgroundColor: "#FFFFFF",
  },

  // 활성화된 선택 완료 버튼
  completeButton: {
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: "#111111",
    justifyContent: "center",
    alignItems: "center",
  },

  // 비활성화된 선택 완료 버튼
  disabledButton: {
    backgroundColor: "#EEEEEE",
  },

  // 선택 완료 버튼 글자
  completeText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  // 비활성화된 버튼 글자
  disabledText: {
    color: "#666666",
  },
});
