import { Choices } from "@/components/PostOptions";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { LEVELS as LEVEL_OPTIONS } from "@/constants/options";
import { useMeetingPhoto } from "@/stores/meetingPhoto";
import { pickPhoto } from "@/utils/pickPhoto";

// 운동 수준 목록
const LEVELS = ["누구나", ...LEVEL_OPTIONS.map((level) => level.label)];

export default function DetailInfoScreen() {
  const router = useRouter();

  // 기본 정보 화면에서 전달받은 데이터
  const basicInfo = useLocalSearchParams<{
    clubId?: string;
    clubName?: string;
    sport: string;
    sportName: string;
    sportOther: string;
    title: string;
    region: string;
    regionName: string;
    date: string;
    startTime: string;
    endTime: string;
  }>();

  const [scope, setScope] = useState("MEMBERS_ONLY");
  const [basis, setBasis] = useState("SELF");
  const [attendance, setAttendance] = useState("");

  // 모집 인원
  const [capacity, setCapacity] = useState("");

  // 운동 수준
  const [level, setLevel] = useState("누구나");

  // 상세 설명
  const [description, setDescription] = useState("");

  // 선택한 사진
  const { photo, setPhoto } = useMeetingPhoto();

  // 모집 인원 숫자만 입력
  const handleCapacityChange = (value: string) => {
    setCapacity(value.replace(/[^0-9]/g, ""));
  };

  // 사진 선택
  const handlePickImage = async () => {
    const picked = await pickPhoto();
    if (picked) setPhoto(picked);
  };

  // 사진 삭제
  const handleRemoveImage = () => {
    setPhoto(null);
  };

  // 모집 인원은 만든 사람을 포함해 2~50명이고, 설명은 서버가 꼭 받는다
  const isCapacityValid = Number(capacity) >= 2 && Number(capacity) <= 50;
  const isValid = isCapacityValid && description.trim().length > 0;

  // 다음 버튼
  const handleNext = () => {
    if (!isValid) return;

    router.push({
      pathname: "/meetings/create/location",
      params: {
        ...basicInfo,
        capacity: String(capacity),
        ...(basicInfo.clubId ? { joinScope: scope } : {}),
        levelBasis: basis,
        attendance,
        level: level,
        description: description.trim(),
      },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* 뒤로 가기 버튼 */}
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

        <Text style={styles.subtitle}>함께할 모임의 세부 내용을 작성해요.</Text>

        {/* 상세 설정 제목 */}
        <Text style={styles.sectionTitle}>상세 설정 · 2/3</Text>

        {/* 모집 인원 */}
        <View style={styles.capacitySection}>
          <Text style={styles.label}>모집 인원</Text>

          <View style={styles.capacityRow}>
            <TextInput
              style={styles.capacityInput}
              placeholder="인원 입력"
              placeholderTextColor="#777777"
              value={capacity}
              onChangeText={handleCapacityChange}
              keyboardType="number-pad"
              maxLength={2}
              accessibilityLabel="모집 인원"
            />

            {capacity.length > 0 && <Text style={styles.capacityUnit}>명</Text>}
          </View>

          {capacity.length > 0 && !isCapacityValid && (
            <Text style={styles.capacityHint}>
              나를 포함해 2~50명으로 입력해 주세요.
            </Text>
          )}
        </View>

        {basicInfo.clubId && (
          <Choices
            label={basicInfo.clubName + " · 참가 자격"}
            value={scope}
            onChange={setScope}
            options={[
              ["MEMBERS_ONLY", "멤버만"],
              ["ANYONE", "누구나"],
            ]}
          />
        )}
        <Choices
          label="출석률"
          value={attendance}
          onChange={setAttendance}
          options={[
            ["", "조건 없음"],
            ["50", "50% 이상"],
            ["70", "70% 이상"],
            ["90", "90% 이상"],
          ]}
        />
        {basicInfo.sport !== "OTHER" && (
          <Choices
            label="수준 기준"
            value={basis}
            onChange={setBasis}
            options={[
              ["SELF", "본인 수준"],
              ["OWN_LEVEL", "OWN 등급"],
            ]}
          />
        )}
        {/* 운동 수준 */}
        <View style={styles.levelSection}>
          <Text style={styles.label}>운동 수준 (선택)</Text>

          <View style={styles.levelRow}>
            {LEVELS.map((item) => {
              const isSelected = level === item;

              return (
                <Pressable
                  key={item}
                  style={[styles.levelChip, isSelected && styles.selectedChip]}
                  onPress={() => setLevel(item)}
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: isSelected,
                  }}
                >
                  <Text
                    style={[
                      styles.levelText,
                      isSelected && styles.selectedText,
                    ]}
                  >
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 상세 설명 */}
        <View style={styles.descriptionSection}>
          <Text style={styles.label}>상세 설명</Text>

          <TextInput
            style={styles.descriptionInput}
            placeholder={"함께할 모임에 대해 자유롭게 작성해 주세요."}
            placeholderTextColor="#777777"
            value={description}
            onChangeText={setDescription}
            maxLength={1000}
            multiline
            textAlignVertical="top"
            accessibilityLabel="상세 설명"
          />
        </View>

        {/* 사진 추가 */}
        <View style={styles.photoSection}>
          <Text style={styles.label}>사진 추가 (선택)</Text>

          <View style={styles.photoRow}>
            {photo ? (
              <View style={styles.previewContainer}>
                <Pressable
                  onPress={handlePickImage}
                  accessibilityLabel="사진 변경"
                  accessibilityRole="button"
                >
                  <Image
                    source={{ uri: photo.uri }}
                    style={styles.previewImage}
                  />
                </Pressable>

                <Pressable
                  style={styles.removeButton}
                  onPress={handleRemoveImage}
                  accessibilityLabel="사진 삭제"
                  accessibilityRole="button"
                >
                  <Ionicons name="close" size={16} color="#FFFFFF" />
                </Pressable>
              </View>
            ) : (
              <Pressable
                style={styles.addPhotoButton}
                onPress={handlePickImage}
                accessibilityLabel="사진 추가"
                accessibilityRole="button"
              >
                <Ionicons name="add" size={30} color="#777777" />
              </Pressable>
            )}
          </View>
        </View>
      </ScrollView>

      {/* 하단 다음 버튼 */}
      <View style={styles.footer}>
        <Pressable
          style={[styles.nextButton, !isValid && styles.disabledButton]}
          disabled={!isValid}
          onPress={handleNext}
          accessibilityRole="button"
          accessibilityState={{
            disabled: !isValid,
          }}
        >
          <Text style={[styles.nextText, !isValid && styles.disabledText]}>
            다음 · 장소 확인
          </Text>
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
    width: 44,
    height: 44,
    marginLeft: 16,
    justifyContent: "center",
    alignItems: "center",
  },

  content: {
    paddingHorizontal: 24,
    paddingTop: 4,
    paddingBottom: 24,
  },

  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#141619",
  },

  subtitle: {
    fontSize: 14,
    lineHeight: 22,
    color: "#777777",
    marginTop: 12,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#141619",
    marginTop: 44,
    marginBottom: 24,
  },

  label: {
    fontSize: 14,
    fontWeight: "500",
    color: "#777777",
    marginBottom: 12,
  },

  capacitySection: {
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
    paddingBottom: 22,
    marginBottom: 40,
  },

  capacityRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 32,
  },

  capacityInput: {
    fontSize: 16,
    color: "#141619",
    paddingVertical: 4,
    paddingHorizontal: 0,
    minWidth: 12,
  },

  capacityUnit: {
    fontSize: 16,
    color: "#141619",
  },

  capacityHint: {
    fontSize: 12,
    color: "#E5484D",
    marginTop: 8,
  },

  levelSection: {
    marginBottom: 44,
  },

  levelRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 8,
  },

  levelChip: {
    minWidth: 84,
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: 999,
    backgroundColor: "#F3F4F5",
    justifyContent: "center",
    alignItems: "center",
  },

  selectedChip: {
    backgroundColor: "#141619",
  },

  levelText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#141619",
  },

  selectedText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },

  descriptionSection: {
    marginBottom: 28,
  },

  descriptionInput: {
    minHeight: 132,
    borderRadius: 16,
    backgroundColor: "#F3F4F5",
    paddingHorizontal: 16,
    paddingVertical: 18,
    fontSize: 16,
    lineHeight: 22,
    color: "#141619",
    marginTop: 8,
  },

  photoSection: {
    marginBottom: 4,
  },

  photoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    gap: 12,
  },

  addPhotoButton: {
    width: 84,
    height: 76,
    borderRadius: 16,
    backgroundColor: "#F3F4F5",
    justifyContent: "center",
    alignItems: "center",
  },

  previewContainer: {
    position: "relative",
    width: 84,
    height: 76,
  },

  previewImage: {
    width: 84,
    height: 76,
    borderRadius: 16,
  },

  removeButton: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#141619",
    justifyContent: "center",
    alignItems: "center",
  },

  footer: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 32,
    backgroundColor: "#FFFFFF",
  },

  nextButton: {
    minHeight: 52,
    borderRadius: 18,
    backgroundColor: "#111111",
    justifyContent: "center",
    alignItems: "center",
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
