import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ParticipationCheckScreen() {
  const router = useRouter();

  const params = useLocalSearchParams<{
    title: string;
    date: string;
  }>();

  const title = params.title || "퇴근 후 가볍게 3km";
  const date = params.date || "11월 25일 (수) · 19:30";

  const handleCheckMyMeetings = () => {
    router.replace("/meetings/manage");
  };

  const handleFindMeetings = () => {
    router.replace("/meetings/manage");
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* 상단 안내 */}
      <Text style={styles.topLabel}>참가 결과 확인</Text>

      {/* 중앙 콘텐츠 */}
      <View style={styles.content}>
        <Image
          source={require("../../../../assets/images/meeting-character.png")}
          style={styles.characterImage}
          resizeMode="contain"
        />

        <Text style={styles.title}>참가 결과를 확인 중이에요</Text>

        <Text style={styles.description}>
          네트워크 연결이 잠시 불안정했어요.
          {"\n"}
          신청이 완료되었을 수 있으니 상태를 확인해 주세요.
        </Text>

        {/* 안내 카드 */}
        <View style={styles.infoCard}>
          <Text style={styles.infoText}>
            다시 참가하기 전에 내 모임에서
            {"\n"}
            참가 상태를 확인해 주세요.
          </Text>
        </View>
      </View>

      {/* 하단 버튼 */}
      <View style={styles.footer}>
        <Pressable style={styles.primaryButton} onPress={handleCheckMyMeetings}>
          <Text style={styles.primaryButtonText}>내 모임에서 확인</Text>
        </Pressable>

        <Pressable style={styles.secondaryButton} onPress={handleFindMeetings}>
          <Text style={styles.secondaryButtonText}>다른 모임 보기</Text>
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
    paddingBottom: 20,
  },

  characterImage: {
    width: 180,
    height: 180,
    marginBottom: 32,
  },

  title: {
    fontSize: 19,
    fontWeight: "700",
    color: "#141619",
    textAlign: "center",
  },

  description: {
    fontSize: 11,
    lineHeight: 19,
    color: "#999999",
    textAlign: "center",
    marginTop: 22,
  },

  infoCard: {
    width: "100%",
    minHeight: 76,
    backgroundColor: "#F3F4F5",
    borderRadius: 13,
    justifyContent: "center",
    paddingHorizontal: 15,
    marginTop: 55,
  },

  infoText: {
    fontSize: 11,
    lineHeight: 17,
    color: "#333333",
  },

  footer: {
    paddingBottom: 22,
  },

  primaryButton: {
    height: 46,
    backgroundColor: "#111111",
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },

  primaryButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  secondaryButton: {
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },

  secondaryButtonText: {
    fontSize: 11,
    color: "#999999",
  },
});
