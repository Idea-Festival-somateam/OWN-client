import { colors } from "@/constants/theme";
import { useMeetingPhoto } from "@/stores/meetingPhoto";
import { getSports } from "@/api/meetings";
import type { SportOption } from "@/types/meeting";
import { showAlert } from "@/utils/dialog";

import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Stack, useRouter, useLocalSearchParams } from "expo-router";
import { useEffect, useState, type ComponentProps } from "react";

import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

// 운동 종목 및 PNG 이미지
const SPORT_ITEMS = [
  {
    name: "러닝",
    aliases: ["RUNNING", "러닝"],
    image: require("../../../../assets/images/sports/running.png"),
  },
  {
    name: "농구",
    aliases: ["BASKETBALL", "농구"],
    image: require("../../../../assets/images/sports/basketball.png"),
  },
  {
    name: "배드민턴",
    aliases: ["BADMINTON", "배드민턴"],
    image: require("../../../../assets/images/sports/badminton.png"),
  },
  {
    name: "축구",
    aliases: ["SOCCER", "축구"],
    image: require("../../../../assets/images/sports/soccer.png"),
  },
  {
    name: "테니스",
    aliases: ["TENNIS", "테니스"],
    image: require("../../../../assets/images/sports/tennis.png"),
  },
  {
    name: "탁구",
    aliases: ["TABLE_TENNIS", "탁구"],
    image: require("../../../../assets/images/sports/table-tennis.png"),
  },
  {
    name: "헬스",
    aliases: ["FITNESS", "헬스"],
    image: require("../../../../assets/images/sports/fitness.png"),
  },
  {
    name: "등산",
    aliases: ["HIKING", "등산"],
    image: require("../../../../assets/images/sports/hiking.png"),
  },
  {
    name: "기타",
    aliases: ["OTHER", "기타"],
    image: require("../../../../assets/images/sports/other.png"),
  },
];

// 전용 그림이 없는 종목
const SPORT_ICONS: Record<
  string,
  ComponentProps<typeof MaterialCommunityIcons>["name"] | undefined
> = {
  FUTSAL: "soccer",
  BASEBALL: "baseball-bat",
  VOLLEYBALL: "volleyball",
  BOWLING: "bowling",
  CYCLING: "bike",
  SWIMMING: "swim",
  CLIMBING: "carabiner",
};

export default function SportSelectionScreen() {
  const router = useRouter();
  const { change } = useLocalSearchParams<{ change?: string }>();

  // 새로 만들기를 시작할 때 지난번에 고른 사진을 비운다
  const setPhoto = useMeetingPhoto((s) => s.setPhoto);
  useEffect(() => {
    if (!change) setPhoto(null);
  }, [change, setPhoto]);

  const [search, setSearch] = useState("");
  const [sports, setSports] = useState<SportOption[]>([]);
  const [selectedSport, setSelectedSport] = useState<SportOption | null>(null);
  const [sportOther, setSportOther] = useState("");
  const [loading, setLoading] = useState(true);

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
          showAlert(
            "조회 실패",
            "운동 종목을 불러오지 못했어요. 다시 시도해 주세요.",
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchSports();

    return () => {
      mounted = false;
    };
  }, []);

  // 서버 데이터와 화면 운동 종목 연결
  const displaySports = sports.map((sport) => ({
    ...sport,
    icon: SPORT_ICONS[sport.code],
    image:
      SPORT_ITEMS.find(
        (item) => item.aliases.includes(sport.code) || item.name === sport.name,
      )?.image ?? SPORT_ITEMS[SPORT_ITEMS.length - 1].image,
  }));
  // 검색 결과
  const filteredSports = displaySports.filter((sport) =>
    sport.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  // 기타 여부
  const isOther =
    selectedSport?.code.toUpperCase() === "OTHER" ||
    selectedSport?.name === "기타";

  // 운동 종목 선택
  const handleSportSelect = (sport: SportOption) => {
    setSelectedSport(sport);

    if (sport.code.toUpperCase() !== "OTHER" && sport.name !== "기타") {
      setSportOther("");
    }
  };

  // 선택 완료
  const handleComplete = () => {
    if (!selectedSport) {
      showAlert("운동 종목 선택", "운동 종목을 선택해 주세요.");
      return;
    }

    if (
      isOther &&
      (sportOther.trim().length < 2 || sportOther.trim().length > 20)
    ) {
      showAlert("운동 이름 확인", "운동 이름을 2~20자로 입력해 주세요.");
      return;
    }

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

  const isDisabled =
    !selectedSport ||
    (isOther &&
      (sportOther.trim().length < 2 || sportOther.trim().length > 20));

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <Pressable
        style={styles.backButton}
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/home")
        }
      >
        <Ionicons name="chevron-back" size={25} color="#171717" />
      </Pressable>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* 제목 */}
        <Text style={styles.title}>운동 종목 선택</Text>

        <Text style={styles.description}>
          모임에서 함께할 운동을 하나 선택해 주세요.
        </Text>

        {/* 검색창 */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={21} color="#888888" />

          <TextInput
            style={styles.searchInput}
            placeholder="운동 종목 검색"
            placeholderTextColor="#999999"
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />

          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={20} color="#999999" />
            </Pressable>
          )}
        </View>

        {/* 운동 종목 목록 */}
        {loading ? (
          <ActivityIndicator
            size="large"
            color="#171717"
            style={styles.loader}
          />
        ) : (
          <View style={styles.grid}>
            {filteredSports.map((sport) => {
              const isSelected = selectedSport?.code === sport.code;

              return (
                <Pressable
                  key={sport.code}
                  style={[styles.sportCard, isSelected && styles.selectedCard]}
                  onPress={() => handleSportSelect(sport)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                >
                  {sport.icon ? (
                    <MaterialCommunityIcons
                      name={sport.icon}
                      size={44}
                      color="#111111"
                      style={styles.sportIcon}
                    />
                  ) : (
                    <Image
                      source={sport.image}
                      style={styles.sportImage}
                      resizeMode="contain"
                    />
                  )}

                  <Text
                    style={[
                      styles.sportName,
                      isSelected && styles.selectedText,
                    ]}
                  >
                    {sport.name}
                  </Text>

                  {isSelected && (
                    <View style={styles.checkIcon}>
                      <Ionicons name="checkmark" size={15} color="#FFFFFF" />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        )}

        {/* 검색 결과 없음 */}
        {!loading && filteredSports.length === 0 && (
          <Text style={styles.emptyText}>
            {sports.length === 0
              ? "운동 종목을 불러오지 못했어요."
              : "검색 결과가 없습니다."}
          </Text>
        )}

        {/* 기타 운동 직접 입력 */}
        {isOther && (
          <View style={styles.otherInputContainer}>
            <Text style={styles.otherTitle}>운동 이름</Text>

            <TextInput
              style={styles.otherInput}
              placeholder="예: 복싱, 스쿼시, 필라테스"
              placeholderTextColor="#999999"
              value={sportOther}
              onChangeText={setSportOther}
              maxLength={20}
              autoCorrect={false}
            />

            <View style={styles.characterCount}>
              <Text style={styles.otherGuide}>
                운동 이름은 2~20자로 입력해 주세요.
              </Text>

              <Text style={styles.countText}>{sportOther.length}/20자</Text>
            </View>

            <View style={styles.previewBox}>
              <Text style={styles.previewGuide}>
                모임 화면에 이렇게 표시돼요.
              </Text>

              <Text style={styles.previewText}>
                운동 종목 · {sportOther.trim() || "운동 이름"}
              </Text>
            </View>
          </View>
        )}

        <Text style={styles.guideText}>
          목록에 없는 운동은 ‘기타’를 선택해 주세요.
        </Text>
      </ScrollView>

      {/* 하단 버튼 */}
      <View style={styles.footer}>
        <Pressable
          disabled={isDisabled}
          onPress={handleComplete}
          style={[styles.completeButton, isDisabled && styles.disabledButton]}
        >
          <Text
            style={[styles.completeText, isDisabled && styles.disabledText]}
          >
            선택 완료
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

// 스타일
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  backButton: {
    width: 44,
    height: 44,
    marginLeft: 10,
    justifyContent: "center",
    alignItems: "center",
  },

  content: {
    paddingHorizontal: 23,
    paddingTop: 20,
    paddingBottom: 30,
  },

  title: {
    fontSize: 29,
    fontWeight: "800",
    color: "#171717",
    marginBottom: 12,
  },

  description: {
    fontSize: 15,
    color: "#999999",
    marginBottom: 32,
  },

  searchBox: {
    height: 54,
    borderWidth: 1,
    borderColor: "#E5E5E5",
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    gap: 12,
    marginBottom: 25,
  },

  searchInput: {
    flex: 1,
    fontSize: 15,
    color: "#171717",
    paddingVertical: 0,
  },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 13,
  },

  sportCard: {
    width: "31.8%",
    aspectRatio: 0.94,
    borderRadius: 22,
    backgroundColor: "#F7F7F7",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "transparent",
    position: "relative",
  },

  selectedCard: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },

  sportImage: {
    width: 48,
    height: 48,
    marginBottom: 8,
  },

  sportIcon: { marginBottom: 6 },

  sportName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#222222",
    marginBottom: 10,
  },

  selectedText: {
    color: colors.accent,
  },

  checkIcon: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent,
    justifyContent: "center",
    alignItems: "center",
  },

  emptyText: {
    textAlign: "center",
    marginTop: 35,
    color: "#999999",
    fontSize: 14,
  },

  loader: {
    marginTop: 60,
  },

  otherInputContainer: {
    marginTop: 25,
    padding: 18,
    borderRadius: 18,
    backgroundColor: "#F7F7F7",
  },

  otherTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#171717",
    marginBottom: 12,
  },

  otherInput: {
    height: 50,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: "#171717",
  },

  characterCount: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
  },

  otherGuide: {
    fontSize: 12,
    color: "#999999",
  },

  countText: {
    fontSize: 12,
    color: "#999999",
  },

  previewBox: {
    marginTop: 18,
    padding: 15,
    borderRadius: 12,
    backgroundColor: "#FFF0EB",
  },

  previewGuide: {
    fontSize: 12,
    color: "#888888",
    marginBottom: 10,
  },

  previewText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#171717",
  },

  guideText: {
    marginTop: 15,
    fontSize: 13,
    color: "#888888",
  },

  footer: {
    paddingHorizontal: 23,
    paddingTop: 12,
    paddingBottom: 25,
    backgroundColor: "#FFFFFF",
  },

  completeButton: {
    height: 56,
    borderRadius: 17,
    backgroundColor: "#111111",
    justifyContent: "center",
    alignItems: "center",
  },

  disabledButton: {
    backgroundColor: "#EEEEEE",
  },

  completeText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  disabledText: {
    color: "#888888",
  },
});
