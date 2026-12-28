import { formatClock } from "@/utils/time";
import { postOptions } from "@/utils/postOptions";
import { Ionicons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { toApiError, USE_MOCK } from "@/api/client";
import { createMeeting, uploadMeetingImage } from "@/api/meetings";
import { useRegions } from "@/hooks/useRegions";
import { useMeetingPhoto } from "@/stores/meetingPhoto";
import { canFindPlace, findPlace, type Coordinates } from "@/utils/geocode";
import type { Region } from "@/types/meeting";
import { pickPhoto } from "@/utils/pickPhoto";
import { levelCodeOf } from "@/utils/post";
import { showAlert } from "@/utils/dialog";

export default function LocationScreen() {
  const router = useRouter();
  const { labelOf } = useRegions();
  const queryClient = useQueryClient();

  // 이전 화면에서 입력한 모임 정보
  const meetingInfo = useLocalSearchParams<{
    clubId?: string;
    clubName?: string;
    joinScope?: string;
    levelBasis?: string;
    attendance?: string;
    sport: string;
    sportName: string;
    sportOther: string;
    title: string;
    region: Region;
    regionName: string;
    date: string;
    startTime: string;
    endTime: string;
    capacity: string;
    level: string;
    description: string;
  }>();

  // 만남 장소 및 대표 사진
  const [location, setLocation] = useState("");
  const { photo, setPhoto } = useMeetingPhoto();

  // 등록 중 상태. 버튼을 빠르게 두 번 눌러도 한 번만 보내도록 ref로도 막는다
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const uploadedRef = useRef<{ uri: string; imageUrl: string } | null>(null);

  // 등록 중에 나갔다가 다시 등록하면 모임이 두 개 생기므로 안드로이드 뒤로 키도 막는다
  useEffect(() => {
    if (!submitting) return;
    const listener = BackHandler.addEventListener(
      "hardwareBackPress",
      () => true,
    );
    return () => listener.remove();
  }, [submitting]);

  // 날짜 및 시간 표시
  const formatDateTime = () => {
    if (!meetingInfo.startTime) return "-";

    const date = new Date(meetingInfo.startTime);

    if (Number.isNaN(date.getTime())) return "-";

    const weekdays = ["일", "월", "화", "수", "목", "금", "토"];

    const month = date.getMonth() + 1;
    const day = date.getDate();
    const weekday = weekdays[date.getDay()];

    return `${month}/${day} (${weekday}) · ${formatClock(date.getHours(), date.getMinutes())}`;
  };

  // 대표 사진 선택
  const handlePickImage = async () => {
    const picked = await pickPhoto();
    if (picked) setPhoto(picked);
  };

  // 대표 사진 삭제
  const handleRemoveImage = () => {
    setPhoto(null);
  };

  // 필수 정보 입력 여부
  const isValid = location.trim().length > 0;

  // 모임 등록
  const handleSubmit = async () => {
    if (!isValid || submittingRef.current) return;

    const start = Date.parse(meetingInfo.startTime),
      end = Date.parse(meetingInfo.endTime);
    const capacity = Number(meetingInfo.capacity);
    if (
      !meetingInfo.sport ||
      (meetingInfo.sport === "OTHER" && !meetingInfo.sportOther?.trim()) ||
      !meetingInfo.region ||
      !Number.isInteger(capacity) ||
      capacity < 2 ||
      capacity > 50 ||
      !(start > Date.now() && end > start)
    ) {
      showAlert(
        "입력 확인",
        "종목, 지역, 모집 인원과 운동 시간을 다시 확인해 주세요.",
      );
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);

    try {
      // 등록만 실패해서 다시 누르면 이미 올린 사진을 그대로 쓴다 (사진은 하루 30장까지다)
      if (photo && uploadedRef.current?.uri !== photo.uri) {
        const { imageUrl } = await uploadMeetingImage({
          uri: photo.uri,
          name: photo.type === "image/png" ? "meeting.png" : "meeting.jpg",
          type: photo.type,
        });
        uploadedRef.current = { uri: photo.uri, imageUrl };
      }
    } catch (error) {
      showAlert("사진을 올리지 못했어요", toApiError(error).message);
      submittingRef.current = false;
      setSubmitting(false);
      return;
    }

    let spot: Coordinates | undefined;
    try {
      if (canFindPlace && !USE_MOCK)
        spot = await findPlace(labelOf(meetingInfo.region), location.trim());
    } catch (error) {
      showAlert("장소 확인", (error as Error).message);
      submittingRef.current = false;
      setSubmitting(false);
      return;
    }

    try {
      const level = levelCodeOf(meetingInfo.level) ?? null;

      const created = await createMeeting({
        ...postOptions(meetingInfo, level),
        title: meetingInfo.title,
        sport: meetingInfo.sport,
        sportOther: meetingInfo.sportOther || null,
        region: meetingInfo.region,
        place: location.trim(),
        ...spot,
        startAt: meetingInfo.startTime,
        endAt: meetingInfo.endTime,
        deadlineAt: null,
        capacity: Number(meetingInfo.capacity),
        imageUrls:
          photo && uploadedRef.current ? [uploadedRef.current.imageUrl] : [],
        description: meetingInfo.description,
      });

      queryClient.invalidateQueries({ queryKey: ["posts"] });

      // 작성 화면을 모두 닫아서, 뒤로 가도 다시 등록하지 못하게 한다
      router.dismissTo("/home");
      router.push({
        pathname: "/meetings/create/complete",
        params: {
          title: created.title,
          sportName: meetingInfo.sportName,
          regionName: meetingInfo.regionName,
          capacity: String(created.capacity),
          startTime: created.startAt,
        },
      });
    } catch (error) {
      const { code, message } = toApiError(error);

      showAlert(
        "모임을 등록하지 못했어요",
        code === "NETWORK"
          ? `${message}\n이미 등록됐을 수도 있으니 내 모임을 먼저 확인해 주세요.`
          : message,
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen
        options={{ headerShown: false, gestureEnabled: !submitting }}
      />

      {/* 뒤로 가기 */}
      <Pressable
        style={styles.backButton}
        onPress={() => router.back()}
        disabled={submitting}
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
            maxLength={100}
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
                  <Image
                    source={{ uri: photo.uri }}
                    style={styles.photoPreview}
                  />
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
                {meetingInfo.clubId &&
                  meetingInfo.clubName +
                    " · " +
                    (meetingInfo.joinScope === "ANYONE" ? "누구나" : "멤버만") +
                    "\n"}
                {meetingInfo.sportName || "-"}
                {levelCodeOf(meetingInfo.level) &&
                meetingInfo.levelBasis === "OWN_LEVEL"
                  ? " · OWN 등급"
                  : ""}
                {meetingInfo.attendance
                  ? " · 출석률 " + meetingInfo.attendance + "% 이상"
                  : ""}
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
          style={[styles.submitButton, !isValid && styles.disabledButton]}
          disabled={!isValid || submitting}
          onPress={handleSubmit}
          accessibilityRole="button"
          accessibilityState={{ disabled: !isValid || submitting }}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={[styles.submitText, !isValid && styles.disabledText]}>
              모임 등록하기
            </Text>
          )}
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
