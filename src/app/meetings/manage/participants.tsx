import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface Participant {
  id: number;
  name: string;
  role: string;
  initial: string;
  color: string;
}

const PARTICIPANTS: Participant[] = [
  {
    id: 1,
    name: "달리기좋아",
    role: "모임장",
    initial: "나",
    color: "#E8F2FF",
  },
  {
    id: 2,
    name: "김러너",
    role: "참가 확정",
    initial: "김",
    color: "#FFF0ED",
  },
  {
    id: 3,
    name: "운동메이트",
    role: "참가 확정",
    initial: "이",
    color: "#F1E9FA",
  },
];

export default function ParticipantsScreen() {
  const router = useRouter();

  const params = useLocalSearchParams<{
    title: string;
    participants: string;
  }>();

  const title = params.title || "퇴근 후 가볍게 3km";
  const participantCount = params.participants || "3/6명";

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 헤더 */}
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color="#141619" />
          </Pressable>

          <Text style={styles.title}>참가자 현황</Text>

          <Text style={styles.subtitle}>{title}</Text>
        </View>

        {/* 참가 인원 */}
        <View style={styles.countCard}>
          <Text style={styles.countTitle}>{participantCount}</Text>

          <Text style={styles.countDescription}>참가 확정 · 남은 자리 3명</Text>
        </View>

        {/* 함께할 멤버 */}
        <View style={styles.memberSection}>
          <Text style={styles.sectionTitle}>함께할 멤버</Text>

          {PARTICIPANTS.map((participant) => (
            <View key={participant.id} style={styles.memberRow}>
              <View
                style={[styles.profile, { backgroundColor: participant.color }]}
              >
                <Text style={styles.profileText}>{participant.initial}</Text>
              </View>

              <View style={styles.memberInfo}>
                <Text style={styles.memberName}>{participant.name}</Text>

                <Text style={styles.memberRole}>{participant.role}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* 하단 버튼 */}
      <View style={styles.footer}>
        <Pressable style={styles.detailButton} onPress={() => router.back()}>
          <Text style={styles.detailButtonText}>모임 상세 보기</Text>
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

  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 30,
  },

  header: {
    marginBottom: 32,
  },

  backButton: {
    width: 32,
    height: 32,
    justifyContent: "center",
    marginBottom: 8,
  },

  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#141619",
  },

  subtitle: {
    fontSize: 12,
    color: "#999999",
    marginTop: 8,
  },

  countCard: {
    height: 80,
    borderRadius: 16,
    backgroundColor: "#F3F4F5",
    paddingHorizontal: 16,
    justifyContent: "center",
    marginBottom: 28,
  },

  countTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#141619",
  },

  countDescription: {
    fontSize: 11,
    color: "#999999",
    marginTop: 5,
  },

  memberSection: {
    marginTop: 0,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#141619",
    marginBottom: 18,
  },

  memberRow: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
    gap: 12,
  },

  profile: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },

  profileText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#333333",
  },

  memberInfo: {
    flex: 1,
    justifyContent: "center",
    gap: 5,
  },

  memberName: {
    fontSize: 13,
    fontWeight: "600",
    color: "#141619",
  },

  memberRole: {
    fontSize: 10,
    color: "#999999",
  },

  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 24,
    backgroundColor: "#FFFFFF",
  },

  detailButton: {
    height: 44,
    borderRadius: 15,
    backgroundColor: "#111111",
    alignItems: "center",
    justifyContent: "center",
  },

  detailButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
