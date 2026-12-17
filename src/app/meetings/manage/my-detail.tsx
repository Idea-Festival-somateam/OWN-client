import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function MyMeetingDetailScreen() {
  const router = useRouter();

  const [cancelModalVisible, setCancelModalVisible] = useState(false);

  const params = useLocalSearchParams<{
    title: string;
    date: string;
    location: string;
    sport: string;
    participants: string;
  }>();

  const title = params.title || "퇴근 후 가볍게 3km";
  const date = params.date || "11월 25일 (수) · 19:30";
  const location = params.location || "상무공원 서쪽 입구";
  const sport = params.sport || "러닝";
  const participants = params.participants || "3/6명";

  // 날짜와 시간 분리
  const dateParts = date.split(" · ");
  const meetingDate = dateParts[0] || "-";
  const meetingTime = dateParts[1] || "-";

  // 채팅방 이동
  const handleChat = () => {
    Alert.alert("채팅방", "채팅방 화면은 추후 연결할 예정이에요.");
  };

  // 참가 취소 확정
  const handleCancel = () => {
    setCancelModalVisible(false);

    router.replace({
      pathname: "/meetings/manage/participation-cancel-complete",
      params: {
        title,
        date,
        location,
        sport,
        participants,
      },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 뒤로 가기 */}
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#141619" />
        </Pressable>

        {/* 화면 제목 */}
        <Text style={styles.pageTitle}>내 모임 상세</Text>

        <Text style={styles.subtitle}>참가가 확정된 운동이에요.</Text>

        {/* 참가 상태 */}
        <View style={styles.statusContainer}>
          <Text style={styles.statusText}>참가 확정</Text>
        </View>

        {/* 모임 제목 */}
        <View style={styles.meetingHeader}>
          <Text style={styles.meetingTitle}>{title}</Text>

          <Text style={styles.meetingSubtitle}>
            {sport} · 초급 환영 · 모임장 달리기좋아
          </Text>
        </View>

        {/* 모임 정보 */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>일정</Text>

            <Text style={styles.infoValue}>{meetingDate}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>시간</Text>

            <Text style={styles.infoValue}>
              {meetingTime === "-" ? "-" : `${meetingTime} - 20:30`}
            </Text>
          </View>

          <Pressable
            style={styles.infoRow}
            onPress={() => Alert.alert("모임 장소", location)}
          >
            <Text style={styles.infoLabel}>장소</Text>

            <View style={styles.locationValue}>
              <Text style={styles.infoValue}>{location}</Text>

              <Ionicons name="chevron-forward" size={17} color="#141619" />
            </View>
          </Pressable>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>모임 인원</Text>

            <Text style={styles.infoValue}>{participants}</Text>
          </View>
        </View>

        {/* 안내 문구 */}
        <Text style={styles.guideText}>
          모임 친구들과 채팅으로 준비물을 확인해요.
        </Text>
      </ScrollView>

      {/* 하단 버튼 */}
      <View style={styles.footer}>
        <Pressable style={styles.chatButton} onPress={handleChat}>
          <Text style={styles.chatButtonText}>채팅방으로 이동</Text>
        </Pressable>

        <Pressable
          style={styles.cancelButton}
          onPress={() => setCancelModalVisible(true)}
        >
          <Text style={styles.cancelButtonText}>참가 취소하기</Text>
        </Pressable>
      </View>

      {/* 참가 취소 확인 바텀시트 */}
      <Modal
        visible={cancelModalVisible}
        transparent={true}
        animationType="slide"
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        onRequestClose={() => setCancelModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          {/* 바텀시트 바깥 배경 */}
          <Pressable
            style={styles.modalBackground}
            onPress={() => setCancelModalVisible(false)}
          />

          {/* 바텀시트 */}
          <View style={styles.bottomSheet}>
            <View style={styles.sheetHandle} />

            <Text style={styles.sheetTitle}>참가를 취소할까요?</Text>

            <Text style={styles.sheetDescription}>
              취소하면 모임 참가 상태가 변경돼요.
              {"\n"}
              취소된 모임은 모임 정책에 따라 재참여할 수 있어요.
            </Text>

            {/* 모임 정보 카드 */}
            <View style={styles.cancelSummary}>
              <Text style={styles.summaryTitle} numberOfLines={1}>
                {title}
              </Text>

              <Text style={styles.summaryDescription}>
                {date} · {location}
              </Text>
            </View>

            {/* 참가 취소 확정 */}
            <Pressable
              style={styles.confirmCancelButton}
              onPress={handleCancel}
            >
              <Text style={styles.confirmCancelText}>참가 취소하기</Text>
            </Pressable>

            {/* 돌아가기 */}
            <Pressable
              style={styles.continueButton}
              onPress={() => setCancelModalVisible(false)}
            >
              <Text style={styles.continueText}>계속 참가하기</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  scrollContent: {
    paddingHorizontal: 26,
    paddingTop: 10,
    paddingBottom: 30,
  },

  backButton: {
    width: 32,
    height: 35,
    justifyContent: "center",
    marginBottom: 12,
  },

  pageTitle: {
    fontSize: 26,
    fontWeight: "700",
    color: "#141619",
  },

  subtitle: {
    fontSize: 14,
    color: "#999999",
    marginTop: 12,
  },

  statusContainer: {
    alignSelf: "flex-start",
    minWidth: 112,
    height: 38,
    borderRadius: 24,
    backgroundColor: "#FFF0ED",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 42,
  },

  statusText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333333",
  },

  meetingHeader: {
    marginTop: 28,
    marginBottom: 40,
  },

  meetingTitle: {
    fontSize: 25,
    fontWeight: "700",
    color: "#141619",
  },

  meetingSubtitle: {
    fontSize: 13,
    color: "#888888",
    marginTop: 16,
  },

  infoCard: {
    backgroundColor: "#F3F4F5",
    borderRadius: 18,
    paddingHorizontal: 19,
    paddingVertical: 24,
    minHeight: 245,
    justifyContent: "space-between",
  },

  infoRow: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },

  infoLabel: {
    fontSize: 14,
    color: "#999999",
  },

  infoValue: {
    fontSize: 14,
    fontWeight: "700",
    color: "#141619",
    textAlign: "right",
  },

  locationValue: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  guideText: {
    fontSize: 14,
    color: "#999999",
    marginTop: 44,
  },

  footer: {
    paddingHorizontal: 26,
    paddingTop: 12,
    paddingBottom: 22,
    backgroundColor: "#FFFFFF",
  },

  chatButton: {
    height: 54,
    borderRadius: 17,
    backgroundColor: "#111111",
    alignItems: "center",
    justifyContent: "center",
  },

  chatButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  cancelButton: {
    height: 58,
    alignItems: "center",
    justifyContent: "center",
  },

  cancelButtonText: {
    fontSize: 14,
    color: "#999999",
  },

  // 바텀시트 배경
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.38)",
    justifyContent: "flex-end",
  },

  modalBackground: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },

  // 바텀시트 본체
  bottomSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 30,
    paddingTop: 12,
    paddingBottom: 28,
  },

  sheetHandle: {
    width: 40,
    height: 5,
    borderRadius: 5,
    backgroundColor: "#E5E5E5",
    alignSelf: "center",
    marginBottom: 38,
  },

  sheetTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#141619",
    marginBottom: 20,
  },

  sheetDescription: {
    fontSize: 12,
    lineHeight: 18,
    color: "#999999",
    marginBottom: 54,
  },

  cancelSummary: {
    backgroundColor: "#F3F4F5",
    borderRadius: 14,
    padding: 14,
    minHeight: 75,
    justifyContent: "center",
    marginBottom: 18,
  },

  summaryTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#141619",
  },

  summaryDescription: {
    fontSize: 10,
    color: "#999999",
    marginTop: 8,
  },

  confirmCancelButton: {
    height: 44,
    borderRadius: 13,
    backgroundColor: "#111111",
    alignItems: "center",
    justifyContent: "center",
  },

  confirmCancelText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },

  continueButton: {
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },

  continueText: {
    color: "#999999",
    fontSize: 12,
  },
});
