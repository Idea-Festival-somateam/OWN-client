import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Alert, Pressable, StyleSheet, View } from "react-native";

type TabName = "home" | "search" | "map" | "chat" | "my";

interface BottomNavigationProps {
  activeTab?: TabName;
}

const TABS: {
  name: TabName;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
}[] = [
  { name: "home", icon: "home-outline", label: "홈" },
  { name: "search", icon: "search-outline", label: "검색" },
  { name: "map", icon: "map-outline", label: "지도" },
  { name: "chat", icon: "chatbubble-outline", label: "채팅" },
  { name: "my", icon: "person-outline", label: "마이" },
];

export default function BottomNavigation({
  activeTab = "my",
}: BottomNavigationProps) {
  const router = useRouter();

  const handleTabPress = (tab: TabName) => {
    switch (tab) {
      case "my":
        router.push("/profile");
        break;

      case "home":
        router.replace("/home");
        break;

      case "chat":
        router.push("/chats");
        break;

      case "search":
      case "map":
        Alert.alert(
          "준비 중",
          `${TABS.find((item) => item.name === tab)?.label} 화면은 아직 개발 중이에요.`,
        );
        break;
    }
  };

  return (
    <View style={styles.container}>
      {TABS.map((tab) => {
        const isActive = activeTab === tab.name;

        return (
          <Pressable
            key={tab.name}
            style={styles.tab}
            onPress={() => handleTabPress(tab.name)}
            accessibilityRole="button"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: isActive }}
          >
            <Ionicons
              name={tab.icon}
              size={23}
              color={isActive ? "#FFFFFF" : "#BDBDBD"}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 58,
    marginHorizontal: 24,
    marginBottom: 8,
    borderRadius: 30,
    backgroundColor: "#141619",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
  },

  tab: {
    flex: 1,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
});
