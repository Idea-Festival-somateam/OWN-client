import BottomNavigation from "@/components/navigation/BottomNavigation";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type MeetingStatus = "참가한 모임" | "만든 모임" | "종료" | "취소";

interface Meeting {
  id: number;
  title: string;
  date: string;
  location: string;
  sport: string;
  participants: string;
  status: MeetingStatus;
  emoji: string;
  imageColor: string;
}

const TABS: MeetingStatus[] = ["참가한 모임", "만든 모임", "종료", "취소"];

const MEETINGS: Meeting[] = [
  {
    id: 1,
    title: "퇴근 후 가볍게 3km",
    date: "11월 25일 (수) · 19:30",
    location: "광주 서구 치평동",
    sport: "러닝",
    participants: "3/6명",
    status: "참가한 모임",
    emoji: "🏃",
    imageColor: "#E6EBD9",
  },
  {
    id: 2,
    title: "초보 배드민턴 한 게임",
    date: "11월 29일 (일) · 14:00",
    location: "광주 서구 풍암동",
    sport: "배드민턴",
    participants: "2/4명",
    status: "참가한 모임",
    emoji: "🏸",
    imageColor: "#E9E5D8",
  },
  {
    id: 3,
    title: "주말 아침 농구",
    date: "12월 2일 (수) · 09:00",
    location: "광주 북구 용봉동",
    sport: "농구",
    participants: "5/8명",
    status: "만든 모임",
    emoji: "🏀",
    imageColor: "#F1E5D8",
  },
  {
    id: 4,
    title: "함께하는 저녁 러닝",
    date: "11월 20일 (금) · 19:00",
    location: "광주 서구 치평동",
    sport: "러닝",
    participants: "6/6명",
    status: "종료",
    emoji: "🏃",
    imageColor: "#E6EBD9",
  },
];

export default function MyMeetingsScreen() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<MeetingStatus>("참가한 모임");

  const filteredMeetings = MEETINGS.filter(
    (meeting) => meeting.status === activeTab,
  );

  const handleMeetingPress = (meeting: Meeting) => {
    const isCreated = meeting.status === "만든 모임";

    router.push({
      pathname: isCreated
        ? "/meetings/manage/detail"
        : "/meetings/manage/my-detail",
      params: {
        title: meeting.title,
        date: meeting.date,
        location: meeting.location,
        sport: meeting.sport,
        participants: meeting.participants,
      },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.header}>
          <Text style={styles.title}>내 모임</Text>
          <Text style={styles.subtitle}>
            참가 중인 운동과 내가 만든 모임을 확인해요.
          </Text>
        </View>

        <View style={styles.tabContainer}>
          {TABS.map((tab) => {
            const selected = activeTab === tab;

            return (
              <Pressable
                key={tab}
                style={[styles.tab, selected && styles.selectedTab]}
                onPress={() => setActiveTab(tab)}
              >
                <Text
                  style={[styles.tabText, selected && styles.selectedTabText]}
                >
                  {tab}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {activeTab === "참가한 모임" ? "다가오는 운동" : activeTab}
          </Text>

          <Text style={styles.meetingCount}>{filteredMeetings.length}개</Text>
        </View>

        {filteredMeetings.length > 0 ? (
          filteredMeetings.map((meeting) => (
            <Pressable
              key={meeting.id}
              style={styles.meetingCard}
              onPress={() => handleMeetingPress(meeting)}
            >
              <View
                style={[
                  styles.meetingImage,
                  { backgroundColor: meeting.imageColor },
                ]}
              >
                <Text style={styles.meetingEmoji}>{meeting.emoji}</Text>
              </View>

              <View style={styles.meetingInfo}>
                <View style={styles.meetingTitleRow}>
                  <Text style={styles.meetingTitle} numberOfLines={1}>
                    {meeting.title}
                  </Text>

                  <Ionicons name="chevron-forward" size={18} color="#999999" />
                </View>

                <Text style={styles.meetingDate}>{meeting.date}</Text>

                <Text style={styles.meetingLocation}>
                  {meeting.sport} · {meeting.location}
                </Text>

                <Text style={styles.participantText}>
                  참가 확정 · {meeting.participants}
                </Text>
              </View>
            </Pressable>
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-outline" size={42} color="#CCCCCC" />

            <Text style={styles.emptyTitle}>아직 모임이 없어요.</Text>

            <Text style={styles.emptyDescription}>
              새로운 운동 모임에 참여해 보세요!
            </Text>
          </View>
        )}

        <Pressable
          style={styles.recommendButton}
          onPress={() =>
            Alert.alert("모임 찾기", "모임 탐색 화면은 추후 연결할 예정이에요.")
          }
        >
          <Text style={styles.recommendText}>다른 운동 모임도 찾아볼까요?</Text>

          <Ionicons name="chevron-forward" size={18} color="#141619" />
        </Pressable>
      </ScrollView>

      <BottomNavigation activeTab="my" />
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
    paddingTop: 28,
    paddingBottom: 24,
  },

  header: {
    marginBottom: 32,
  },

  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#141619",
  },

  subtitle: {
    fontSize: 13,
    color: "#999999",
    marginTop: 8,
  },

  tabContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 38,
    gap: 6,
  },

  tab: {
    flex: 1,
    height: 38,
    borderRadius: 24,
    backgroundColor: "#F4F5F6",
    justifyContent: "center",
    alignItems: "center",
  },

  selectedTab: {
    backgroundColor: "#141619",
  },

  tabText: {
    fontSize: 11,
    color: "#666666",
    fontWeight: "500",
  },

  selectedTabText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: "#141619",
  },

  meetingCount: {
    fontSize: 12,
    color: "#999999",
  },

  meetingCard: {
    flexDirection: "row",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
    gap: 12,
  },

  meetingImage: {
    width: 76,
    height: 76,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  meetingEmoji: {
    fontSize: 34,
  },

  meetingInfo: {
    flex: 1,
    justifyContent: "center",
  },

  meetingTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  meetingTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: "#141619",
  },

  meetingDate: {
    fontSize: 11,
    color: "#999999",
    marginTop: 7,
  },

  meetingLocation: {
    fontSize: 11,
    color: "#777777",
    marginTop: 5,
  },

  participantText: {
    fontSize: 11,
    color: "#333333",
    fontWeight: "600",
    marginTop: 6,
  },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 65,
  },

  emptyTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#333333",
    marginTop: 16,
  },

  emptyDescription: {
    fontSize: 12,
    color: "#999999",
    marginTop: 8,
  },

  recommendButton: {
    marginTop: 32,
    minHeight: 58,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: "#F3F4F5",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  recommendText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#141619",
  },
});
