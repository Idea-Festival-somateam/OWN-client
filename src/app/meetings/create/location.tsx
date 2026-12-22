import { isAxiosError } from "axios";
import { toApiError } from "@/api/client";
import { useQueryClient } from "@tanstack/react-query";
import { createMeeting, uploadMeetingImage } from "@/api/meetings";
import type { CreatePostRequest, Level, Region } from "@/types/meeting";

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

export default function LocationScreen() {
  const cache = useQueryClient();
  const router = useRouter();

  // 이전 화면에서 입력한 모임 정보
  const meetingInfo = useLocalSearchParams<{
    sport: string;
    sportName?: string;
    sportOther?: string;
    title: string;
    region: string;
    date: string;
    startTime: string;
    endTime: string;
    capacity: string;
    level: string;
    description: string;
    mime?: string;
    photo: string;
  }>();

  // 만남 장소 및 대표 사진
  const [location, setLocation] = useState("");
  const [mime, setMime] = useState(meetingInfo.mime ?? "");
  const [photo, setPhoto] = useState<string | null>(meetingInfo.photo || null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 날짜 및 시간 표시
  const formatDateTime = () => {
    if (!meetingInfo.startTime) return "-";

    const date = new Date(meetingInfo.startTime);

    if (Number.isNaN(date.getTime())) return "-";

    const weekdays = ["일", "월", "화", "수", "목", "금", "토"];

    const month = date.getMonth() + 1;
    const day = date.getDate();
    const weekday = weekdays[date.getDay()];

    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");

    return `${month}/${day} (${weekday}) · ${hours}:${minutes}`;
  };

  // 운동 종목 표시
  const getSportName = () => {
    if (meetingInfo.sport === "OTHER") {
      return meetingInfo.sportOther?.trim() || "기타";
    }

    return meetingInfo.sportName || meetingInfo.sport || "-";
  };

  // 대표 사진 선택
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

  // 대표 사진 삭제
  const handleRemoveImage = () => {
    setPhoto(null);
  };

  // 필수 정보 입력 여부
  const isValid = location.trim().length > 0;

  // 지역 코드 변환
  // 현재 백엔드에서는 광주 5개 구 코드만 지원
  const getRegionCode = (fullRegion: string): Region => {
    const parts = fullRegion.trim().split(/\s+/);

    const city = parts[0];
    const district = parts[1];

    if (city !== "광주광역시") {
      throw new Error("현재 서버에서는 광주광역시 지역만 등록할 수 있어요.");
    }

    const map: Record<string, Region> = {
      동구: "DONG_GU",
      서구: "SEO_GU",
      남구: "NAM_GU",
      북구: "BUK_GU",
      광산구: "GWANGSAN_GU",
    };

    const regionCode = map[district];

    if (!regionCode) {
      throw new Error("활동 지역을 다시 선택해 주세요.");
    }

    return regionCode;
  };

  // 운동 수준 코드 변환
  const getLevel = (level: string): Level | null => {
    const map: Record<string, Level> = {
      입문: "ENTRY",
      초급: "BEGINNER",
      중급: "INTERMEDIATE",
      고급: "ADVANCED",
    };

    return map[level] ?? null;
  };

  // 모임 등록
  const handleSubmit = async () => {
    if (!isValid || isSubmitting) return;

    try {
      setIsSubmitting(true);

      // 운동 종목 확인
      if (!meetingInfo.sport) {
        throw new Error("운동 종목을 다시 선택해 주세요.");
      }

      // 기타 운동 이름 확인
      const sportOther =
        meetingInfo.sport === "OTHER"
          ? meetingInfo.sportOther?.trim() || ""
          : null;

      if (
        meetingInfo.sport === "OTHER" &&
        (sportOther === null || sportOther.length < 2 || sportOther.length > 20)
      ) {
        throw new Error("기타 운동 이름은 2~20자로 입력해 주세요.");
      }

      // 지역 코드 확인
      const regionCode = getRegionCode(meetingInfo.region);

      // 날짜 및 시간 확인
      const startAt = new Date(meetingInfo.startTime);
      const endAt = new Date(meetingInfo.endTime);

      if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
        throw new Error("운동 날짜와 시간을 확인해 주세요.");
      }

      if (endAt <= startAt) {
        throw new Error("종료 시간은 시작 시간보다 늦어야 해요.");
      }

      // 모집 인원 확인
      const capacity = Number(meetingInfo.capacity);

      if (!Number.isInteger(capacity) || capacity < 2 || capacity > 50) {
        throw new Error("모집 인원을 다시 확인해 주세요.");
      }

      // 이미지 업로드
      let imageUrls: string[] = [];

      if (photo) {
        const fileName = mime === "image/png" ? "meeting.png" : "meeting.jpg";

        const uploaded = await uploadMeetingImage({
          uri: photo,
          name: fileName,
          type: mime,
        });

        imageUrls = [uploaded.imageUrl];
      }

      // 운동 수준
      const level = getLevel(meetingInfo.level);

      // API 요청 데이터
      const requestData: CreatePostRequest = {
        title: meetingInfo.title.trim(),

        sport: meetingInfo.sport,

        sportOther,

        region: regionCode,

        place: location.trim(),

        startAt: startAt.toISOString(),

        endAt: endAt.toISOString(),

        deadlineAt: null,

        capacity,

        conditions: {
          levelMin: level,
          levelMax: level,
          gender: null,
          ageMin: null,
          ageMax: null,
        },

        imageUrls,

        description: meetingInfo.description || "",
      };

      // 모집글 생성 API
      const createdMeeting = await createMeeting(requestData);

      void cache.invalidateQueries({ queryKey: ["posts"] });
      router.replace({
        pathname: "/meetings/create/complete",
        params: {
          title: createdMeeting.title,
          sport: meetingInfo.sport,
          sportName: getSportName(),
          region: meetingInfo.region,
          capacity: String(createdMeeting.capacity),
          startTime: createdMeeting.startAt,
        },
      });
    } catch (error) {
      Alert.alert(
        "등록 실패",
        isAxiosError(error)
          ? toApiError(error).message
          : error instanceof Error
            ? error.message
            : "모임 등록에 실패했어요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* 뒤로 가기 */}
      <Pressable
        style={styles.backButton}
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel="뒤로 가기"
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

        <Text style={styles.subtitle}>
          3/3 · 마지막으로 모임 장소를 확인해요.
        </Text>

        {/* 만남 장소 */}
        <View style={styles.locationSection}>
          <Text style={styles.sectionTitle}>만남 장소 (필수)</Text>

          <TextInput
            style={styles.locationInput}
            placeholder="만남 장소를 입력해 주세요"
            placeholderTextColor="#777777"
            value={location}
            onChangeText={setLocation}
            accessibilityLabel="만남 장소"
          />
        </View>

        {/* 대표 사진 */}
        <View style={styles.photoSection}>
          <Text style={styles.sectionTitle}>대표 사진 (선택)</Text>

          <View style={styles.photoRow}>
            {photo ? (
              <View style={styles.photoWrapper}>
                <Pressable onPress={handlePickImage}>
                  <Image source={{ uri: photo }} style={styles.photoPreview} />
                </Pressable>

                <Pressable
                  style={styles.removeButton}
                  onPress={handleRemoveImage}
                  accessibilityRole="button"
                  accessibilityLabel="대표 사진 삭제"
                >
                  <Ionicons name="close" size={16} color="#FFFFFF" />
                </Pressable>
              </View>
            ) : (
              <Pressable
                style={styles.addPhotoButton}
                onPress={handlePickImage}
                accessibilityRole="button"
                accessibilityLabel="대표 사진 추가"
              >
                <Ionicons name="add" size={24} color="#777777" />
              </Pressable>
            )}

            <Text style={styles.photoDescription}>
              사진을 추가하지 않아도 등록할 수 있어요.
            </Text>
          </View>
        </View>

        {/* 등록 내용 확인 */}
        <View style={styles.summarySection}>
          <Text style={styles.sectionTitle}>등록 내용 확인</Text>

          <View style={styles.summaryBox}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>모임 제목</Text>

              <Text style={styles.summaryValue}>
                {meetingInfo.title || "-"}
              </Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>운동 종목</Text>

              <Text style={styles.summaryValue}>
                {getSportName()}
                {meetingInfo.level ? ` · ${meetingInfo.level}` : ""}
              </Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>날짜 · 시간</Text>

              <Text style={styles.summaryValue}>{formatDateTime()}</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* 하단 등록 버튼 */}
      <View style={styles.footer}>
        <Pressable
          style={[
            styles.submitButton,
            (!isValid || isSubmitting) && styles.disabledButton,
          ]}
          disabled={!isValid || isSubmitting}
          onPress={handleSubmit}
          accessibilityRole="button"
          accessibilityState={{
            disabled: !isValid || isSubmitting,
          }}
        >
          <Text
            style={[
              styles.submitText,
              (!isValid || isSubmitting) && styles.disabledText,
            ]}
          >
            {isSubmitting ? "등록 중..." : "모임 등록하기"}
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
    width: 44,
    height: 44,
    marginLeft: 16,
    marginTop: 10,
    marginBottom: 10,
    alignItems: "center",
    justifyContent: "center",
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
    color: "#777777",
    marginTop: 12,
    lineHeight: 22,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#141619",
    marginBottom: 22,
  },

  locationSection: {
    marginTop: 52,
    marginBottom: 30,
  },

  locationInput: {
    minHeight: 56,
    borderRadius: 16,
    backgroundColor: "#F3F4F5",
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 16,
    color: "#141619",
  },

  photoSection: {
    marginBottom: 42,
  },

  photoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },

  addPhotoButton: {
    width: 94,
    height: 82,
    borderRadius: 16,
    backgroundColor: "#F3F4F5",
    alignItems: "center",
    justifyContent: "center",
  },

  photoWrapper: {
    position: "relative",
  },

  photoPreview: {
    width: 94,
    height: 82,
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
    alignItems: "center",
    justifyContent: "center",
  },

  photoDescription: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: "#777777",
  },

  summarySection: {
    marginBottom: 8,
  },

  summaryBox: {
    backgroundColor: "#F3F4F5",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 18,
    minHeight: 150,
    gap: 20,
  },

  summaryRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 16,
  },

  summaryLabel: {
    fontSize: 14,
    color: "#666666",
  },

  summaryValue: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: "#141619",
    textAlign: "right",
  },

  footer: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 40,
    backgroundColor: "#FFFFFF",
  },

  submitButton: {
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: "#111111",
    alignItems: "center",
    justifyContent: "center",
  },

  submitText: {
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
