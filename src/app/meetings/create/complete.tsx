import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import {
    Alert,
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function CompleteScreen() {
  const router = useRouter();

  // 이전 화면에서 전달받은 모임 정보
  const meetingInfo = useLocalSearchParams<{
    title: string;
    sport: string;
    region: string;
    capacity: string;
    startTime: string;
  }>();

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

    return `${month}월 ${day}일 (${weekday}) · ${hours}:${minutes}`;
  };

  // 내 모임 보기
  const handleMyMeetings = () => {
    Alert.alert("내 모임 보기", "추후 연결할 예정이에요.");
  };

  // 홈으로 돌아가기
  const handleHome = () => {
    router.dismissAll();
    router.replace("/");
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen
        options={{
          headerShown: false,
          gestureEnabled: false,
        }}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.headerTitle}>모임 생성 완료</Text>

        {/* 모임 생성 완료 안내 */}
        <View style={styles.successSection}>
          <Image
            source={require("../../../../assets/images/meeting-complete.png")}
            style={styles.character}
            resizeMode="contain"
          />

          <Text style={styles.title}>모임이 등록되었어요!</Text>

          <Text style={styles.description}>
            이제 함께 운동할 메이트를 기다려 봐요.
          </Text>
        </View>

        {/* 등록한 모임 정보 */}
        <View style={styles.meetingBox}>
          <Text style={styles.meetingTitle}>
            {meetingInfo.title || "모임 제목"}
          </Text>

          <Text style={styles.meetingDate}>{formatDateTime()}</Text>

          <Text style={styles.meetingDetail}>
            {meetingInfo.sport || "-"}
            {" · "}
            {meetingInfo.region || "-"}
            {" · "}
            정원 {meetingInfo.capacity || "-"}명
          </Text>
        </View>
      </ScrollView>

      {/* 하단 버튼 */}
      <View style={styles.footer}>
        <Pressable style={styles.myMeetingButton} onPress={handleMyMeetings}>
          <Text style={styles.myMeetingText}>내 모임 보기</Text>
        </Pressable>

        <Pressable style={styles.homeButton} onPress={handleHome}>
          <Text style={styles.homeText}>홈으로 돌아가기</Text>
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

  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 24,
  },

  headerTitle: {
    fontSize: 14,
    fontWeight: "500",
    color: "#777777",
    textAlign: "center",
  },

  successSection: {
    alignItems: "center",
    marginTop: 64,
  },

  character: {
    width: 160,
    height: 160,
    marginBottom: 22,
  },

  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#141619",
    textAlign: "center",
  },

  description: {
    fontSize: 14,
    color: "#777777",
    textAlign: "center",
    marginTop: 24,
    lineHeight: 22,
  },

  meetingBox: {
    backgroundColor: "#F3F4F5",
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 22,
    minHeight: 136,
    marginTop: 60,
  },

  meetingTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#141619",
    marginBottom: 20,
  },

  meetingDate: {
    fontSize: 13,
    color: "#777777",
    lineHeight: 20,
    marginBottom: 8,
  },

  meetingDetail: {
    fontSize: 13,
    color: "#777777",
    lineHeight: 20,
  },

  footer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
    backgroundColor: "#FFFFFF",
  },

  myMeetingButton: {
    minHeight: 48,
    backgroundColor: "#111111",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },

  myMeetingText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  homeButton: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
  },

  homeText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#777777",
  },
});
