import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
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

import { useRegions } from "@/hooks/useRegions";

type PickerType = "date" | "start" | "end" | null;

export default function BasicInfoScreen() {
  const router = useRouter();

  // 이전 화면에서 선택한 운동 종목
  const { sport, sportName, sportOther } = useLocalSearchParams<{
    sport: string;
    sportName: string;
    sportOther: string;
  }>();

  // 기본 정보 관리
  const [title, setTitle] = useState("");
  const [region, setRegion] = useState("");
  const { regions, labelOf, isError, refetch } = useRegions();

  // 날짜 및 시간 관리
  const [date, setDate] = useState<Date | null>(null);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [endTime, setEndTime] = useState<Date | null>(null);

  const [picker, setPicker] = useState<PickerType>(null);

  // 선택 가능한 최대 날짜
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const maxDate = new Date(today);
  maxDate.setDate(maxDate.getDate() + 30);

  // 날짜 표시 형식
  const formatDate = (value: Date) => {
    const weekdays = ["일", "월", "화", "수", "목", "금", "토"];

    return (
      `${value.getFullYear()}년 ` +
      `${value.getMonth() + 1}월 ` +
      `${value.getDate()}일 ` +
      `(${weekdays[value.getDay()]})`
    );
  };

  // 시간 표시 형식
  const formatTime = (value: Date) => {
    const hours = String(value.getHours()).padStart(2, "0");
    const minutes = String(value.getMinutes()).padStart(2, "0");

    return `${hours}:${minutes}`;
  };

  // 필수 정보 입력 여부
  const isValid = Boolean(
    title.trim() && sport && region && date && startTime && endTime,
  );

  // 다음 버튼
  const handleNext = () => {
    if (!isValid || !date || !startTime || !endTime) return;

    const start = new Date(date);

    start.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);

    const end = new Date(date);

    end.setHours(endTime.getHours(), endTime.getMinutes(), 0, 0);

    if (start <= new Date()) {
      Alert.alert(
        "운동 시간 확인",
        "현재 시간 이후로 운동 시간을 설정해 주세요.",
      );
      return;
    }

    // 날짜만 고르면 30일 뒤 늦은 시각이 30일을 넘을 수 있다
    if (start.getTime() > Date.now() + 30 * 24 * 60 * 60 * 1000) {
      Alert.alert(
        "운동 시간 확인",
        "운동 시간은 지금부터 30일 안으로 설정해 주세요.",
      );
      return;
    }

    if (end <= start) {
      Alert.alert("운동 시간 확인", "종료 시간은 시작 시간보다 늦어야 해요.");
      return;
    }

    router.push({
      pathname: "/meetings/create/detail",
      params: {
        sport,
        sportName,
        sportOther,
        title: title.trim(),
        region,
        regionName: labelOf(region),
        date: formatDate(date),
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* 뒤로 가기 */}
      <Pressable
        style={styles.backButton}
        onPress={() => router.back()}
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
        <Text style={styles.title}>모임 만들기</Text>

        <Text style={styles.description}>함께할 사람을 모집해 볼까요?</Text>

        <Text style={styles.sectionTitle}>기본 정보</Text>

        {/* 모임 제목 */}
        <View style={styles.field}>
          <Text style={styles.label}>모임 제목</Text>

          <TextInput
            style={styles.input}
            placeholder="모임 제목을 입력해 주세요"
            placeholderTextColor="#777777"
            value={title}
            onChangeText={setTitle}
            maxLength={40}
            accessibilityLabel="모임 제목"
          />
        </View>

        {/* 운동 종목 */}
        <View style={styles.sportSection}>
          <Text style={styles.label}>운동 종목</Text>

          <Pressable
            style={styles.sportBox}
            onPress={() =>
              router.push({
                pathname: "/meetings/create/sport",
                params: { change: "1" },
              })
            }
            accessibilityRole="button"
            accessibilityLabel="다른 운동 선택"
          >
            <Text style={styles.sportName}>{sportName || "운동 종목 선택"}</Text>

            <View style={styles.changeSport}>
              <Text style={styles.changeText}>다른 운동 선택</Text>

              <Ionicons name="chevron-forward" size={14} color="#777777" />
            </View>
          </Pressable>
        </View>

        {/* 활동 지역 */}
        <View style={styles.field}>
          <Text style={styles.label}>활동 지역</Text>

          <View style={styles.regionRow}>
            {regions.map((item) => {
              const isSelected = region === item.code;

              return (
                <Pressable
                  key={item.code}
                  style={[styles.regionChip, isSelected && styles.selectedChip]}
                  onPress={() => setRegion(item.code)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                >
                  <Text
                    style={[
                      styles.regionText,
                      isSelected && styles.selectedText,
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}

            {isError && regions.length === 0 && (
              <Pressable onPress={() => refetch()} accessibilityRole="button">
                <Text style={styles.changeText}>
                  지역을 불러오지 못했어요. 눌러서 다시 시도
                </Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* 운동 날짜 */}
        <Pressable
          style={styles.field}
          onPress={() => setPicker("date")}
          accessibilityRole="button"
          accessibilityLabel="운동 날짜 선택"
        >
          <Text style={styles.label}>운동 날짜</Text>

          <Text style={[styles.valueText, !date && styles.placeholder]}>
            {date ? formatDate(date) : "날짜를 선택해 주세요"}
          </Text>
        </Pressable>

        {/* 운동 시간 */}
        <View style={styles.field}>
          <Text style={styles.label}>운동 시간</Text>

          <View style={styles.timeRow}>
            <Pressable
              onPress={() => setPicker("start")}
              accessibilityRole="button"
              accessibilityLabel="시작 시간 선택"
            >
              <Text
                style={[styles.valueText, !startTime && styles.placeholder]}
              >
                {startTime ? formatTime(startTime) : "시작 시간"}
              </Text>
            </Pressable>

            <Text style={styles.timeSeparator}>–</Text>

            <Pressable
              onPress={() => setPicker("end")}
              accessibilityRole="button"
              accessibilityLabel="종료 시간 선택"
            >
              <Text style={[styles.valueText, !endTime && styles.placeholder]}>
                {endTime ? formatTime(endTime) : "종료 시간"}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* 날짜 및 시간 선택창 */}
      {picker && (
        <DateTimePicker
          value={
            picker === "date"
              ? (date ?? new Date())
              : picker === "start"
                ? (startTime ?? new Date())
                : (endTime ?? startTime ?? new Date())
          }
          mode={picker === "date" ? "date" : "time"}
          display="default"
          is24Hour={true}
          minimumDate={picker === "date" ? today : undefined}
          maximumDate={picker === "date" ? maxDate : undefined}
          onChange={(event, value) => {
            const currentPicker = picker;

            setPicker(null);

            if (event.type !== "set" || !value) return;

            if (currentPicker === "date") {
              setDate(value);
            } else if (currentPicker === "start") {
              setStartTime(value);
            } else {
              setEndTime(value);
            }
          }}
        />
      )}

      {/* 하단 다음 버튼 */}
      <View style={styles.footer}>
        <Pressable
          style={[styles.nextButton, !isValid && styles.disabledButton]}
          disabled={!isValid}
          onPress={handleNext}
          accessibilityRole="button"
          accessibilityState={{ disabled: !isValid }}
        >
          <Text style={[styles.nextText, !isValid && styles.disabledText]}>
            다음
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  backButton: {
    marginBottom: 10,
    width: 44,
    height: 44,
    marginLeft: 16,
    marginTop: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  content: {
    paddingHorizontal: 22,
    paddingTop: 4,
    paddingBottom: 24,
    marginLeft: 16,
    marginRight: 16,
  },

  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#141619",
  },

  description: {
    fontSize: 14,
    color: "#777777",
    marginTop: 12,
    lineHeight: 22,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#141619",
    marginTop: 40,
    marginBottom: 26,
  },

  field: {
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
    paddingBottom: 22,
    marginBottom: 28,
  },

  label: {
    fontSize: 14,
    fontWeight: "500",
    color: "#777777",
    marginBottom: 10,
  },

  input: {
    fontSize: 16,
    color: "#141619",
    paddingVertical: 4,
    minHeight: 32,
  },

  regionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  regionChip: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: "#F3F4F5",
    justifyContent: "center",
    alignItems: "center",
  },

  selectedChip: {
    backgroundColor: "#141619",
  },

  regionText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#141619",
  },

  selectedText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },

  sportSection: {
    marginTop: 8,
    marginBottom: 22,
  },

  sportBox: {
    minHeight: 60,
    borderRadius: 18,
    backgroundColor: "#F3F4F5",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    marginTop: 8,
  },

  sportName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#141619",
  },

  changeSport: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },

  changeText: {
    fontSize: 13,
    color: "#666666",
  },

  valueText: {
    fontSize: 16,
    color: "#141619",
    paddingVertical: 4,
  },

  placeholder: {
    color: "#777777",
  },

  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  timeSeparator: {
    fontSize: 16,
    color: "#141619",
  },

  footer: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 40,
    backgroundColor: "#FFFFFF",
  },

  nextButton: {
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: "#111111",
    alignItems: "center",
    justifyContent: "center",
  },

  nextText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  disabledButton: {
    backgroundColor: "#EEEEEE",
  },

  disabledText: {
    color: "#666666",
  },
});
