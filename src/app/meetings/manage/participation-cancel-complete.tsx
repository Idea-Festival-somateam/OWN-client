import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ParticipationCancelCompleteScreen() {
  const router = useRouter();

  const params = useLocalSearchParams<{
    title: string;
    date: string;
    location: string;
    sport: string;
    participants: string;
  }>();

  const title = params.title || "퇴근 후 가볍게 3km";
  const date = params.date || "11월 25일 (수) · 19:30";
  const sport = params.sport || "러닝";

  const handleFindMeeting = () => {
    router.replace("/meetings/manage");
  };

  const handleMyMeetings = () => {
    router.replace("/meetings/manage");
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* 상단 안내 */}
      <Text style={styles.topLabel}>참가 상태 변경 완료</Text>

      {/* 중앙 콘텐츠 */}
      <View style={styles.content}>
        {/* 캐릭터 이미지 */}
        <Image
          source={require("../../../../assets/images/meeting-character.png")}
          style={styles.characterImage}
          resizeMode="contain"
        />

        {/* 완료 제목 */}
        <Text style={styles.title}>참가가 취소되었어요</Text>

        <Text style={styles.description}>
          다음에 더 잘 맞는 운동에서 만나요!
        </Text>

        {/* 모임 정보 카드 */}
        <View style={styles.meetingCard}>
          <Text style={styles.meetingTitle} numberOfLines={1}>
            {title}
          </Text>

          <Text style={styles.meetingStatus}>참가 취소 · {date}</Text>
        </View>
      </View>

      {/* 하단 버튼 */}
      <View style={styles.footer}>
        <Pressable style={styles.primaryButton} onPress={handleFindMeeting}>
          <Text style={styles.primaryButtonText}>다른 모임 찾아보기</Text>
        </Pressable>

        <Pressable style={styles.secondaryButton} onPress={handleMyMeetings}>
          <Text style={styles.secondaryButtonText}>내 모임으로</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 22,
  },

  topLabel: {
    textAlign: "center",
    fontSize: 11,
    color: "#999999",
    marginTop: 28,
  },

  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 25,
  },

  characterImage: {
    width: 180,
    height: 180,
    marginBottom: 35,
  },

  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#141619",
    textAlign: "center",
  },

  description: {
    fontSize: 12,
    color: "#999999",
    marginTop: 18,
    textAlign: "center",
  },

  meetingCard: {
    width: "100%",
    minHeight: 90,
    backgroundColor: "#F3F4F5",
    borderRadius: 16,
    padding: 17,
    justifyContent: "center",
    marginTop: 45,
  },

  meetingTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#141619",
  },

  meetingStatus: {
    fontSize: 11,
    color: "#999999",
    marginTop: 12,
  },

  footer: {
    paddingBottom: 22,
  },

  primaryButton: {
    height: 46,
    backgroundColor: "#111111",
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  primaryButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  secondaryButton: {
    height: 45,
    alignItems: "center",
    justifyContent: "center",
  },

  secondaryButtonText: {
    fontSize: 12,
    color: "#999999",
  },
});
