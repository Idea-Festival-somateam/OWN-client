import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// 운동 수준 목록
const LEVELS = ["누구나", "초급", "중급"] as const;

type Level = (typeof LEVELS)[number];

export default function DetailInfoScreen() {
  const router = useRouter();

  // 기본 정보 화면에서 전달받은 데이터
  const basicInfo = useLocalSearchParams<{
    sport: string;
    title: string;
    region: string;
    date: string;
    startTime: string;
    endTime: string;
  }>();

  // 모집 인원
  const [capacity, setCapacity] = useState("");

  // 운동 수준
  const [level, setLevel] = useState<Level>("누구나");

  // 상세 설명
  const [description, setDescription] = useState("");

  // 선택한 사진
  const [mime, setMime] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);

  // 모집 인원 숫자만 입력
  const handleCapacityChange = (value: string) => {
    setCapacity(value.replace(/[^0-9]/g, ""));
  };

  // 사진 선택
  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        const asset = result.assets[0];
        const type =
          asset.mimeType ||
          (/\.png$/i.test(asset.uri)
            ? "image/png"
            : /\.jpe?g$/i.test(asset.uri)
              ? "image/jpeg"
              : "");
        if (
          !["image/jpeg", "image/png"].includes(type) ||
          (asset.fileSize ?? 0) > 5 * 1024 * 1024
        ) {
          Alert.alert("5MB 이하의 JPG 또는 PNG 사진을 선택해 주세요.");
          return;
        }
        setMime(type);
        setPhoto(asset.uri);
      }
    } catch {
      Alert.alert("사진을 불러오지 못했어요", "잠시 후 다시 시도해 주세요.");
    }
  };

  // 사진 삭제
  const handleRemoveImage = () => {
    setPhoto(null);
  };

  // 모집 인원 유효성 검사
  const isValid =
    capacity.trim() !== "" &&
    Number.isSafeInteger(Number(capacity)) &&
    Number(capacity) >= 2 &&
    Number(capacity) <= 50 &&
    !!description.trim();

  // 다음 버튼
  const handleNext = () => {
    if (!isValid) return;

    router.push({
      pathname: "/meetings/create/location",
      params: {
        ...basicInfo,
        capacity: String(capacity),
        level: level,
        description: description.trim(),
        mime,
        photo: photo ?? "",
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
              accessibilityLabel="모집 인원"
            />

            {capacity.length > 0 && <Text style={styles.capacityUnit}>명</Text>}
          </View>
        </View>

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
          <Text style={styles.label}>상세 설명 (필수)</Text>

          <TextInput
            style={styles.descriptionInput}
            placeholder={"함께할 모임에 대해 자유롭게 작성해 주세요."}
            placeholderTextColor="#777777"
            maxLength={1000}
            value={description}
            onChangeText={setDescription}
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
                  <Image source={{ uri: photo }} style={styles.previewImage} />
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

  levelSection: {
    marginBottom: 44,
  },

  levelRow: {
    flexDirection: "row",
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
