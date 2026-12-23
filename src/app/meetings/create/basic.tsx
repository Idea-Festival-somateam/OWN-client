import { PostIdentity } from "@/components/PostOptions";
import type { PostingClub } from "@/api/postClubs";
import { sportLabel } from "@/utils/post";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { RegionLevelItem as RegionItem } from "@/api/regions";
import { colors } from "@/constants/theme";
import { useRegionLevel } from "@/hooks/useRegions";
import { showAlert } from "@/utils/dialog";

type PickerType = "date" | "start" | "end" | null;
type DropdownType = "city" | "district" | "dong" | null;
type FieldKey = "title" | "sport" | "region" | "date" | "time";

// 빈 필수 항목 아래에 보여줄 문구 (피그마 G-04)
const REQUIRED: Record<FieldKey, string> = {
  title: "모임 제목을 입력해 주세요.",
  sport: "운동 종목을 선택해 주세요.",
  region: "활동 지역을 선택해 주세요.",
  date: "운동 날짜를 선택해 주세요.",
  time: "운동 시간을 선택해 주세요.",
};

// 입력칸 아래의 오류 문구
function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <View style={styles.errorRow} accessibilityLiveRegion="polite">
      <Text style={styles.errorMark}>!</Text>
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

export default function BasicInfoScreen() {
  const router = useRouter();

  // 이전 화면에서 전달받은 운동 종목
  const params = useLocalSearchParams<{
    sport: string;
    sportName?: string;
    sportOther?: string;
  }>();

  const [asClub, setAsClub] = useState(false);
  const [club, setClub] = useState<PostingClub | null>(null);
  const sport = club?.sport ?? params.sport ?? "";
  const sportName = club
    ? sportLabel(club.sport, club.sportOther)
    : (params.sportName ?? sport);
  const sportOther = club ? (club.sportOther ?? "") : (params.sportOther ?? "");

  // 기본 정보 관리
  const [title, setTitle] = useState("");

  // 3단계 지역 선택
  const [selectedCity, setSelectedCity] = useState<RegionItem | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState<RegionItem | null>(
    null,
  );
  const [selectedDong, setSelectedDong] = useState<RegionItem | null>(null);

  const [openDropdown, setOpenDropdown] = useState<DropdownType>(null);

  // 지역 3단계는 서버(GET /v1/regions/sido, /sigungu, /dong)에서 받는다. 위 단계를 고르면 아래 단계를 부른다.
  const sidoQuery = useRegionLevel("sido");
  const sigunguQuery = useRegionLevel("sigungu", selectedCity?.code);
  const dongQuery = useRegionLevel("dong", selectedDistrict?.code);

  // 날짜 및 시간 관리
  const [date, setDate] = useState<Date | null>(null);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [endTime, setEndTime] = useState<Date | null>(null);

  const [picker, setPicker] = useState<PickerType>(null);

  // 하위 지역 목록
  const cityOptions = sidoQuery.data ?? [];
  const districtOptions = sigunguQuery.data ?? [];
  const dongOptions = dongQuery.data ?? [];

  // 지역 선택 여부
  const isRegionSelected = Boolean(
    selectedCity && selectedDistrict && selectedDong,
  );

  // 최종 선택 지역
  const selectedRegionName = isRegionSelected
    ? `${selectedCity!.name} ${selectedDistrict!.name} ${selectedDong!.name}`
    : "";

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

  // 비어 있는 필수 항목. 공백만 입력한 제목도 빈 것으로 본다.
  const missing: Record<FieldKey, boolean> = {
    title: !title.trim(),
    sport: !sport || (asClub && !club),
    region: !isRegionSelected,
    date: !date,
    time: !startTime || !endTime,
  };
  const isValid = !Object.values(missing).some(Boolean);

  // 다음을 한 번 누른 뒤부터 빈 항목을 모두 알려준다. 제목은 입력칸을 벗어나면 바로 알려준다.
  const [submitted, setSubmitted] = useState(false);
  const [titleTouched, setTitleTouched] = useState(false);
  const errorOf = (key: FieldKey) =>
    missing[key] && (submitted || (key === "title" && titleTouched))
      ? REQUIRED[key]
      : undefined;

  // 다음을 눌렀을 때 첫 번째 빈 항목으로 스크롤한다.
  const scrollRef = useRef<ScrollViewInstance>(null);
  // 화면에 그리지 않는 값이라 상태로 바꾸지 않고 한 객체에 담아 둔다.
  const [fieldY] = useState<Partial<Record<FieldKey, number>>>(() => ({}));
  const trackY =
    (key: FieldKey) => (e: { nativeEvent: { layout: { y: number } } }) => {
      fieldY[key] = e.nativeEvent.layout.y;
    };

  // 시·도 선택
  const handleCitySelect = (item: RegionItem) => {
    setSelectedCity(item);
    setSelectedDistrict(null);
    setSelectedDong(null);
    setOpenDropdown(null);
  };

  // 시·군·구 선택
  const handleDistrictSelect = (item: RegionItem) => {
    setSelectedDistrict(item);
    setSelectedDong(null);
    setOpenDropdown(null);
  };

  // 읍·면·동 선택
  const handleDongSelect = (item: RegionItem) => {
    setSelectedDong(item);

    setOpenDropdown(null);
  };

  // 드롭다운마다 쓰는 지역 목록 요청
  const queryOf = (type: DropdownType) =>
    type === "city"
      ? sidoQuery
      : type === "district"
        ? sigunguQuery
        : dongQuery;

  // 드롭다운 열기 및 닫기
  const toggleDropdown = (type: DropdownType) => {
    // 목록을 받지 못했으면 열 때 다시 받는다
    const query = queryOf(type);
    if (query.isError) void query.refetch();
    setOpenDropdown((prev) => (prev === type ? null : type));
  };

  // 공통 드롭다운
  const renderDropdown = (
    type: DropdownType,
    placeholder: string,
    selectedItem: RegionItem | null,
    disabled: boolean,
    options: RegionItem[],
    onSelect: (item: RegionItem) => void,
  ) => {
    const isOpen = openDropdown === type;

    return (
      <View style={styles.dropdownWrapper}>
        <Pressable
          style={[styles.regionSelector, disabled && styles.disabledSelector]}
          disabled={disabled}
          onPress={() => toggleDropdown(type)}
          accessibilityRole="button"
          accessibilityState={{
            disabled,
            expanded: isOpen,
          }}
        >
          <Text
            style={[styles.regionText, !selectedItem && styles.placeholder]}
          >
            {selectedItem?.name ?? placeholder}
          </Text>

          <Ionicons
            name={isOpen ? "chevron-up" : "chevron-down"}
            size={20}
            color="#777777"
          />
        </Pressable>

        {isOpen && (
          <View style={styles.regionList}>
            <ScrollView
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator
              style={styles.regionScroll}
            >
              {options.length > 0 ? (
                options.map((item) => {
                  const isSelected = selectedItem?.code === item.code;

                  return (
                    <Pressable
                      key={item.code}
                      style={[
                        styles.regionItem,
                        isSelected && styles.selectedRegionItem,
                      ]}
                      onPress={() => onSelect(item)}
                    >
                      <Text
                        style={[
                          styles.regionItemText,
                          isSelected && styles.selectedRegionText,
                        ]}
                      >
                        {item.name}
                      </Text>

                      {isSelected && (
                        <Ionicons name="checkmark" size={20} color="#141619" />
                      )}
                    </Pressable>
                  );
                })
              ) : (
                <View style={styles.emptyRegion}>
                  <Text style={styles.emptyRegionText}>
                    {queryOf(type).isFetching
                      ? "지역을 불러오는 중이에요."
                      : queryOf(type).isError
                        ? "지역을 불러오지 못했어요. 다시 눌러 주세요."
                        : "아직 등록된 지역이 없어요."}
                  </Text>
                </View>
              )}
            </ScrollView>
          </View>
        )}
      </View>
    );
  };

  // 다음 버튼
  const handleNext = () => {
    if (!isValid || !date || !startTime || !endTime) {
      setSubmitted(true);
      const first = (Object.keys(missing) as FieldKey[]).find(
        (key) => missing[key],
      );
      const y = first ? fieldY[first] : undefined;
      if (y !== undefined)
        scrollRef.current?.scrollTo({ y: Math.max(y - 16, 0), animated: true });
      return;
    }

    const start = new Date(date);

    start.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);

    const end = new Date(date);

    end.setHours(endTime.getHours(), endTime.getMinutes(), 0, 0);

    if (start <= new Date()) {
      showAlert(
        "운동 시간 확인",
        "현재 시간 이후로 운동 시간을 설정해 주세요.",
      );
      return;
    }

    // 서버에는 시·군·구 코드(Region)를 보낸다. 읍·면·동은 화면에만 쓴다.
    const region = selectedDistrict!.code;
    if (start.getTime() > Date.now() + 30 * 24 * 60 * 60 * 1000) {
      showAlert(
        "운동 시간 확인",
        "운동 시간은 지금부터 30일 안으로 설정해 주세요.",
      );
      return;
    }
    if (end <= start) {
      showAlert("운동 시간 확인", "종료 시간은 시작 시간보다 늦어야 해요.");
      return;
    }

    router.push({
      pathname: "/meetings/create/detail",
      params: {
        ...(club ? { clubId: String(club.clubId), clubName: club.name } : {}),
        sport,
        sportName,
        sportOther: sport === "OTHER" ? sportOther : "",
        title: title.trim(),
        region,
        regionName: selectedRegionName,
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
        ref={scrollRef}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* 화면 제목 */}
        <Text style={styles.title}>모임 만들기</Text>

        <Text style={styles.description}>함께할 사람을 모집해 볼까요?</Text>

        <Text style={styles.sectionTitle}>기본 정보</Text>

        <PostIdentity
          club={club}
          onChange={setClub}
          show={asClub}
          setShow={setAsClub}
        />
        {/* 모임 제목 */}
        <View
          style={[styles.field, errorOf("title") && styles.fieldError]}
          onLayout={trackY("title")}
        >
          <Text style={styles.label}>모임 제목</Text>

          <TextInput
            style={styles.input}
            placeholder="모임 제목을 입력해 주세요"
            placeholderTextColor="#777777"
            value={title}
            onChangeText={setTitle}
            maxLength={40}
            onBlur={() => setTitleTouched(true)}
            accessibilityLabel="모임 제목"
          />
          <FieldError message={errorOf("title")} />
        </View>

        {/* 운동 종목 */}
        <View style={styles.sportSection} onLayout={trackY("sport")}>
          <Text style={styles.label}>운동 종목</Text>

          <Pressable
            style={styles.sportBox}
            disabled={asClub}
            onPress={() =>
              router.push({
                pathname: "/meetings/create/sport",
                params: { change: "1" },
              })
            }
            accessibilityRole="button"
            accessibilityLabel={asClub ? "클럽 종목" : "다른 운동 선택"}
          >
            <View>
              <Text style={styles.sportName}>
                {asClub && !club
                  ? "클럽을 선택해 주세요"
                  : sport === "OTHER"
                    ? `기타 (${sportOther})`
                    : sportName}
              </Text>
            </View>

            {!asClub && (
              <View style={styles.changeSport}>
                <Text style={styles.changeText}>다른 운동 선택</Text>

                <Ionicons name="chevron-forward" size={14} color="#777777" />
              </View>
            )}
          </Pressable>
          <FieldError
            message={
              asClub && !club && errorOf("sport")
                ? "클럽을 선택해 주세요."
                : errorOf("sport")
            }
          />
        </View>

        {/* 활동 지역 */}
        <View
          style={[styles.field, errorOf("region") && styles.fieldError]}
          onLayout={trackY("region")}
        >
          <Text style={styles.label}>활동 지역</Text>

          {/* 시·도 */}
          {renderDropdown(
            "city",
            "시·도를 선택해 주세요",
            selectedCity,
            false,
            cityOptions,
            handleCitySelect,
          )}

          {/* 시·군·구 */}
          {renderDropdown(
            "district",
            "시·군·구를 선택해 주세요",
            selectedDistrict,
            !selectedCity,
            districtOptions,
            handleDistrictSelect,
          )}

          {/* 읍·면·동 */}
          {renderDropdown(
            "dong",
            "읍·면·동을 선택해 주세요",
            selectedDong,
            !selectedDistrict,
            dongOptions,
            handleDongSelect,
          )}

          {/* 최종 선택 지역 */}
          {isRegionSelected && (
            <View style={styles.selectedRegionBox}>
              <Ionicons name="location" size={17} color="#141619" />

              <Text style={styles.selectedRegionText}>
                {selectedRegionName}
              </Text>
            </View>
          )}
          <FieldError message={errorOf("region")} />
        </View>

        {/* 운동 날짜 */}
        <Pressable
          style={[styles.field, errorOf("date") && styles.fieldError]}
          onLayout={trackY("date")}
          onPress={() => setPicker("date")}
          accessibilityRole="button"
          accessibilityLabel="운동 날짜 선택"
        >
          <Text style={styles.label}>운동 날짜</Text>

          <Text style={[styles.valueText, !date && styles.placeholder]}>
            {date ? formatDate(date) : "날짜를 선택해 주세요"}
          </Text>
          <FieldError message={errorOf("date")} />
        </Pressable>

        {/* 운동 시간 */}
        <View
          style={[styles.field, errorOf("time") && styles.fieldError]}
          onLayout={trackY("time")}
        >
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
          <FieldError message={errorOf("time")} />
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
        {/* 빈 항목이 있어도 누를 수 있어야 어떤 항목이 빠졌는지 알려줄 수 있다 */}
        <Pressable
          style={styles.nextButton}
          onPress={handleNext}
          accessibilityRole="button"
        >
          <Text style={styles.nextText}>다음</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

// 화면 스타일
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

  fieldError: {
    borderBottomColor: colors.danger,
  },

  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
  },

  errorMark: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.danger,
  },

  errorText: {
    fontSize: 13,
    color: colors.danger,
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

  dropdownWrapper: {
    marginBottom: 10,
  },

  regionSelector: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: "#F3F4F5",
  },

  disabledSelector: {
    opacity: 0.4,
  },

  regionText: {
    fontSize: 15,
    color: "#141619",
  },

  regionList: {
    marginTop: 7,
    borderWidth: 1,
    borderColor: "#E5E5E5",
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
  },

  regionScroll: {
    maxHeight: 220,
  },

  regionItem: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
  },

  selectedRegionItem: {
    backgroundColor: "#F3F4F5",
  },

  regionItemText: {
    fontSize: 15,
    color: "#333333",
  },

  emptyRegion: {
    padding: 20,
    alignItems: "center",
  },

  emptyRegionText: {
    fontSize: 13,
    color: "#999999",
  },

  selectedRegionBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F3F4F5",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginTop: 8,
  },

  selectedRegionText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#141619",
  },

  placeholder: {
    color: "#777777",
  },

  valueText: {
    fontSize: 16,
    color: "#141619",
    paddingVertical: 4,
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
});
