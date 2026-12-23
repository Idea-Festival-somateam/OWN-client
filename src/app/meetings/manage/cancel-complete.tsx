import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function CancelCompleteScreen() {
  const router = useRouter();

  const params = useLocalSearchParams<{
    title: string;
  }>();

  const title = params.title || "모임";

  const handleMyMeetings = () => {
    router.dismissTo({
      pathname: "/meetings/manage",
      params: { tab: "취소" },
    });
  };

  const handleHome = () => {
    router.replace("/home");
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <Text style={styles.topLabel}>모집 상태 변경 완료</Text>

      <View style={styles.content}>
        <Image
          source={require("../../../../assets/images/meeting-character.png")}
          style={styles.characterImage}
          resizeMode="contain"
        />

        <Text style={styles.title}>모집이 취소되었어요</Text>

        <Text style={styles.description}>
          참가 중인 멤버에게 취소 안내가 전달돼요.
        </Text>

        <View style={styles.meetingCard}>
          <Text style={styles.meetingTitle}>{title}</Text>

          <Text style={styles.meetingStatus}>모집 취소 · 신규 참가 불가</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Pressable style={styles.primaryButton} onPress={handleMyMeetings}>
          <Text style={styles.primaryButtonText}>내 모임 보기</Text>
        </Pressable>

        <Pressable style={styles.secondaryButton} onPress={handleHome}>
          <Text style={styles.secondaryButtonText}>홈으로 돌아가기</Text>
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
    fontSize: 12,
    color: "#999999",
    marginTop: 28,
  },

  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 30,
  },

  characterPlaceholder: {
    width: 145,
    height: 145,
    borderRadius: 75,
    backgroundColor: "#FFF0ED",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 35,
  },

  characterEmoji: {
    fontSize: 75,
  },

  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#141619",
  },

  description: {
    fontSize: 12,
    color: "#999999",
    marginTop: 18,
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
  characterImage: {
    width: 180,
    height: 180,
    marginBottom: 35,
  },
});
