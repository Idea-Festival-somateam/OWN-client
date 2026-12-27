import { useQueryClient } from "@tanstack/react-query";
import { toApiError } from "@/api/client";
import {
  getMeetingDetail,
  updateMeeting,
  updateMeetingSchedule,
} from "@/api/meetings";

import { DateField } from "@/components/DateField";
import { RegionField } from "@/components/RegionField";
import { TimeRangeField } from "@/components/TimeRangeField";
import type { PostDetail, Region } from "@/types/meeting";

import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";

import { useEffect, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

export default function MeetingEditScreen() {
  const cache = useQueryClient();
  const router = useRouter();

  const { postId } = useLocalSearchParams<{
    postId: string;
  }>();

  const id = Number(postId);

  const [meeting, setMeeting] = useState<PostDetail | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // 수정 데이터
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [capacity, setCapacity] = useState("4");

  const [region, setRegion] = useState<Region>("");
  const [place, setPlace] = useState("");

  const [startDate, setStartDate] = useState<Date | null>(null);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [endTime, setEndTime] = useState<Date | null>(null);

  // 기존 모임 정보 불러오기
  useEffect(() => {
    let active = true;

    const loadMeeting = async () => {
      try {
        if (!Number.isSafeInteger(id) || id <= 0) {
          throw new Error("올바르지 않은 모임 정보입니다.");
        }

        const data = await getMeetingDetail(id);

        if (!active) return;

        if (data.myParticipation !== "AUTHOR") {
          throw new Error("모임장만 수정할 수 있습니다.");
        }

        setMeeting(data);

        setTitle(data.title);
        setDescription(data.description ?? "");
        setCapacity(String(data.capacity));

        setRegion(data.region);
        setPlace(data.place);

        const start = new Date(data.startAt);
        const end = new Date(data.endAt);

        setStartDate(start);
        setStartTime(start);
        setEndTime(end);
      } catch (error) {
        if (active) {
          Alert.alert(
            "모임 정보를 불러오지 못했어요.",
            toApiError(error).message,
            [
              {
                text: "확인",
                onPress: () => router.back(),
              },
            ],
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadMeeting();

    return () => {
      active = false;
    };
  }, [id, router]);

  // 날짜 및 시간 결합
  const combineDateTime = (date: Date, time: Date) => {
    const result = new Date(date);

    result.setHours(time.getHours(), time.getMinutes(), 0, 0);

    return result;
  };

  // 수정 내용 저장
  const handleSave = async () => {
    if (!meeting || saving) return;

    if (!title.trim()) {
      Alert.alert("확인", "모임 제목을 입력해 주세요.");
      return;
    }

    if (title.trim().length > 40) {
      Alert.alert("확인", "모임 제목은 40자 이하로 입력해 주세요.");
      return;
    }

    if (!description.trim()) {
      Alert.alert("확인", "모임 소개를 입력해 주세요.");
      return;
    }

    if (description.length > 1000) {
      Alert.alert("확인", "모임 소개는 1000자 이하로 입력해 주세요.");
      return;
    }

    const parsedCapacity = Number(capacity);

    if (
      !Number.isInteger(parsedCapacity) ||
      parsedCapacity < 2 ||
      parsedCapacity > 50
    ) {
      Alert.alert("확인", "모집 인원은 2명 이상 50명 이하로 입력해 주세요.");
      return;
    }

    if (!place.trim()) {
      Alert.alert("확인", "만남 장소를 입력해 주세요.");
      return;
    }

    if (!startDate || !startTime || !endTime) {
      Alert.alert("확인", "운동 날짜와 시간을 선택해 주세요.");
      return;
    }

    const start = combineDateTime(startDate, startTime);
    const end = combineDateTime(startDate, endTime);

    if (start <= new Date()) {
      Alert.alert("확인", "운동 시작 시간은 현재 시간 이후로 설정해 주세요.");
      return;
    }

    if (end <= start) {
      Alert.alert("확인", "종료 시간은 시작 시간보다 늦어야 합니다.");
      return;
    }

    if (parsedCapacity < meeting.confirmedCount) {
      Alert.alert(
        "확인",
        `현재 참가 인원인 ${meeting.confirmedCount}명보다 적게 설정할 수 없습니다.`,
      );
      return;
    }

    setSaving(true);

    try {
      // 제목, 소개, 모집 인원 수정
      const postChanged =
        title.trim() !== meeting.title ||
        description.trim() !== meeting.description ||
        parsedCapacity !== meeting.capacity;

      if (postChanged) {
        await updateMeeting(meeting.postId, {
          title: title.trim(),
          description: description.trim(),
          capacity: parsedCapacity,
        });
      }

      // 일정 및 장소 수정
      const startChanged =
        start.toISOString() !== new Date(meeting.startAt).toISOString();

      const endChanged =
        end.toISOString() !== new Date(meeting.endAt).toISOString();

      const scheduleChanged =
        startChanged ||
        endChanged ||
        region !== meeting.region ||
        place.trim() !== meeting.place;

      if (scheduleChanged) {
        // 기존 마감 시간이 새로운 시작 시간 이후라면
        // 새로운 일정에 맞춰 마감 시간을 조정해야 함.
        const oldDeadline = new Date(meeting.deadlineAt);

        const deadlineAt =
          !meeting.deadlineCustom ||
          Number.isNaN(oldDeadline.getTime()) ||
          oldDeadline <= new Date() ||
          oldDeadline > start
            ? null
            : meeting.deadlineAt;

        const schedule = {
          startAt: start.toISOString(),
          endAt: end.toISOString(),
          deadlineAt,
          region,
          place: place.trim(),
        };
        try {
          await updateMeetingSchedule(meeting.postId, schedule);
        } catch (e) {
          if (toApiError(e).code !== "REOPEN_DECISION_REQUIRED") throw e;
          const reopen = await new Promise<boolean>((resolve) =>
            Alert.alert(
              "모집을 다시 열까요?",
              "변경한 일정으로 모집을 재개할 수 있어요.",
              [
                { text: "마감 유지", onPress: () => resolve(false) },
                { text: "다시 모집", onPress: () => resolve(true) },
              ],
              { cancelable: false },
            ),
          );
          await updateMeetingSchedule(meeting.postId, { ...schedule, reopen });
        }
      }

      Alert.alert("수정 완료", "모임 정보가 수정되었습니다.", [
        {
          text: "확인",
          onPress: () => {
            router.replace({
              pathname: "/meetings/manage/detail",
              params: {
                postId: String(meeting.postId),
                refresh: String(Date.now()),
              },
            });
          },
        },
      ]);
    } catch (error) {
      Alert.alert("수정 실패", toApiError(error).message);
    } finally {
      void cache.invalidateQueries({ queryKey: ["posts"] });
      void cache.invalidateQueries({
        queryKey: ["post", String(meeting.postId)],
      });
      setSaving(false);
    }
  };

  // 로딩 화면
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />

        <View style={styles.center}>
          <ActivityIndicator size="large" color="#141619" />
          <Text style={styles.loadingText}>모임 정보를 불러오고 있어요.</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!meeting) {
    return (
      <SafeAreaView style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />

        <View style={styles.center}>
          <Text>모임 정보를 불러오지 못했어요.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* 헤더 */}
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#141619" />
        </Pressable>

        <Text style={styles.headerTitle}>모임 수정하기</Text>

        <Text style={styles.headerDescription}>
          변경할 모임 정보를 입력해 주세요.
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* 모임 제목 */}
        <View style={styles.section}>
          <Text style={styles.label}>모임 제목</Text>

          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            maxLength={40}
            placeholder="모임 제목을 입력해 주세요."
            placeholderTextColor="#999999"
          />

          <Text style={styles.counter}>{title.length}/40</Text>
        </View>

        {/* 모임 소개 */}
        <View style={styles.section}>
          <Text style={styles.label}>모임 소개</Text>

          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            multiline
            maxLength={1000}
            textAlignVertical="top"
            placeholder="모임에 대한 소개를 작성해 주세요."
            placeholderTextColor="#999999"
          />

          <Text style={styles.counter}>{description.length}/1000</Text>
        </View>

        {/* 모집 인원 */}
        <View style={styles.section}>
          <Text style={styles.label}>모집 인원</Text>

          <TextInput
            style={styles.input}
            value={capacity}
            onChangeText={setCapacity}
            keyboardType="number-pad"
            maxLength={2}
            placeholder="모집 인원"
          />

          <Text style={styles.helper}>
            현재 확정 인원: {meeting.confirmedCount}명
          </Text>
        </View>

        {/* 활동 지역 */}
        <View style={styles.section}>
          <Text style={styles.label}>활동 지역</Text>

          <RegionField value={region} onChange={setRegion} />
        </View>

        {/* 만남 장소 */}
        <View style={styles.section}>
          <Text style={styles.label}>만남 장소</Text>

          <TextInput
            style={styles.input}
            value={place}
            onChangeText={setPlace}
            placeholder="만남 장소를 입력해 주세요."
            placeholderTextColor="#999999"
          />
        </View>

        {/* 운동 날짜 */}
        <View style={styles.section}>
          <Text style={styles.label}>운동 날짜</Text>

          <DateField value={startDate} onChange={setStartDate} />
        </View>

        {/* 운동 시간 */}
        <View style={styles.section}>
          <Text style={styles.label}>운동 시간</Text>

          <TimeRangeField
            date={startDate}
            start={startTime}
            end={endTime}
            onChange={(start, end) => {
              setStartTime(start);
              setEndTime(end);
            }}
          />
        </View>
      </ScrollView>

      {/* 하단 저장 버튼 */}
      <View style={styles.footer}>
        <Pressable
          style={[styles.saveButton, saving && styles.disabledButton]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>수정 완료</Text>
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

  header: {
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 20,
  },

  backButton: {
    width: 36,
    height: 36,
    justifyContent: "center",
    marginBottom: 12,
  },

  headerTitle: {
    fontSize: 23,
    fontWeight: "700",
    color: "#141619",
  },

  headerDescription: {
    fontSize: 12,
    color: "#999999",
    marginTop: 10,
  },

  content: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 30,
  },

  section: {
    marginBottom: 28,
  },

  label: {
    fontSize: 14,
    fontWeight: "700",
    color: "#141619",
    marginBottom: 12,
  },

  input: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: "#F3F4F5",
    paddingHorizontal: 15,
    paddingVertical: 14,
    fontSize: 14,
    color: "#141619",
  },

  textArea: {
    minHeight: 120,
    paddingTop: 15,
  },

  counter: {
    fontSize: 10,
    color: "#999999",
    textAlign: "right",
    marginTop: 7,
  },

  helper: {
    fontSize: 11,
    color: "#999999",
    marginTop: 8,
  },

  footer: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 22,
    backgroundColor: "#FFFFFF",
  },

  saveButton: {
    height: 50,
    borderRadius: 15,
    backgroundColor: "#111111",
    alignItems: "center",
    justifyContent: "center",
  },

  saveButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  disabledButton: {
    opacity: 0.5,
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  loadingText: {
    fontSize: 12,
    color: "#999999",
    marginTop: 14,
  },
});
