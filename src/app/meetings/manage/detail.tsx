import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function MeetingDetailScreen() {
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

  // 모집 취소 확정
  const handleCancelRecruitment = () => {
    setCancelModalVisible(false);

    router.replace({
      pathname: "/meetings/manage/cancel-complete",
      params: {
        title,
      },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* 헤더 */}
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#141619" />
        </Pressable>

        <Text style={styles.headerTitle}>모임 상세 정보</Text>

        <Text style={styles.subtitle}>참여 전에 일정과 준비물을 확인해요.</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 모임 대표 카드 */}
        <View style={styles.meetingBanner}>
          <View style={styles.bannerInfo}>
            <Text style={styles.meetingTitle}>{title}</Text>

            <Text style={styles.meetingSubtitle}>
              {sport} · 초급 환영 · 모집 중
            </Text>
          </View>

          <Image
            source={require("../../../../assets/images/meeting-character.png")}
            style={styles.characterImage}
            resizeMode="contain"
          />
        </View>

        {/* 모임 기본 정보 */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>운동 일정</Text>

            <Text style={styles.infoValue}>{date}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>모임 장소</Text>

            <Text style={styles.infoValue}>{location}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>참가 인원</Text>

            <Text style={styles.infoValue}>{participants} · 남은 3자리</Text>
          </View>
        </View>

        {/* 모임 소개 */}
        <View style={styles.descriptionSection}>
          <Text style={styles.sectionTitle}>모임 소개</Text>

          <Text style={styles.description}>
            천천히 3km 함께 달려요. 처음 오시는 분도
            {"\n"}
            부담 없이 참가할 수 있어요.
          </Text>
        </View>
      </ScrollView>

      {/* 하단 모집 취소 버튼 */}
      <View style={styles.footer}>
        <Pressable
          style={styles.joinButton}
          onPress={() => setCancelModalVisible(true)}
        >
          <Text style={styles.joinButtonText}>모집 취소하기</Text>
        </Pressable>
      </View>

      {/* 모집 취소 확인 바텀시트 */}
      <Modal
        visible={cancelModalVisible}
        transparent={true}
        animationType="slide"
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        onRequestClose={() => setCancelModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          {/* 바텀시트 바깥 영역 */}
          <Pressable
            style={styles.modalBackground}
            onPress={() => setCancelModalVisible(false)}
          />

          {/* 바텀시트 */}
          <View style={styles.bottomSheet}>
            <View style={styles.sheetHandle} />

            <Text style={styles.sheetTitle}>모집을 취소할까요?</Text>

            <Text style={styles.sheetDescription}>
              참가 확정된 3명에게 취소 안내가 전달돼요.
              {"\n"}
              취소된 모임에는 새 참가자가 들어올 수 없어요.
            </Text>

            {/* 모임 정보 */}
            <View style={styles.cancelSummary}>
              <Text style={styles.summaryTitle} numberOfLines={1}>
                {title}
              </Text>

              <Text style={styles.summaryDescription}>
                현재 확정 {participants}
              </Text>
            </View>

            {/* 모집 취소 확정 */}
            <Pressable
              style={styles.confirmCancelButton}
              onPress={handleCancelRecruitment}
            >
              <Text style={styles.confirmCancelText}>모집 취소하기</Text>
            </Pressable>

            {/* 취소하지 않고 돌아가기 */}
            <Pressable
              style={styles.continueButton}
              onPress={() => setCancelModalVisible(false)}
            >
              <Text style={styles.continueText}>계속 모집하기</Text>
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

  header: {
    paddingHorizontal: 21,
    paddingTop: 8,
  },

  backButton: {
    width: 32,
    height: 32,
    justifyContent: "center",
    marginBottom: 10,
  },

  headerTitle: {
    fontSize: 21,
    fontWeight: "700",
    color: "#141619",
  },

  subtitle: {
    fontSize: 12,
    color: "#999999",
    marginTop: 10,
  },

  scrollContent: {
    paddingHorizontal: 21,
    paddingTop: 36,
    paddingBottom: 20,
  },

  meetingBanner: {
    minHeight: 74,
    backgroundColor: "#FFF0ED",
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },

  bannerInfo: {
    flex: 1,
  },

  meetingTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#141619",
  },

  meetingSubtitle: {
    fontSize: 11,
    color: "#444444",
    marginTop: 7,
  },

  characterImage: {
    width: 80,
    height: 80,
  },

  infoCard: {
    backgroundColor: "#F3F4F5",
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 21,
    minHeight: 150,
    justifyContent: "space-between",
    marginBottom: 25,
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginVertical: 5,
    gap: 10,
  },

  infoLabel: {
    fontSize: 12,
    color: "#999999",
  },

  infoValue: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    color: "#141619",
    textAlign: "right",
  },

  descriptionSection: {
    marginBottom: 43,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#141619",
    marginBottom: 15,
  },

  description: {
    fontSize: 12,
    lineHeight: 19,
    color: "#333333",
  },

  // 하단 버튼
  footer: {
    paddingHorizontal: 21,
    paddingTop: 12,
    paddingBottom: 24,
    backgroundColor: "#FFFFFF",
  },

  joinButton: {
    height: 48,
    borderRadius: 15,
    backgroundColor: "#111111",
    alignItems: "center",
    justifyContent: "center",
  },

  joinButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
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
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },

  // 상단 손잡이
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

  // 취소할 모임 정보
  cancelSummary: {
    backgroundColor: "#F3F4F5",
    borderRadius: 14,
    padding: 14,
    minHeight: 58,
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
    marginTop: 6,
  },

  // 모집 취소 확정 버튼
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

  // 계속 모집하기 버튼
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
