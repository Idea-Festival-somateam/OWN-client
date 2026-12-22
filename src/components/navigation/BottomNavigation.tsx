import { useRouter } from "expo-router";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import ChatIcon from "../../../image/Icon chat.svg";
import HomeIcon from "../../../image/Icon home.svg";
import MapIcon from "../../../image/Icon map.svg";
import SearchTabIcon from "../../../image/Icon search.svg";
import UserIcon from "../../../image/Icon user.svg";

type TabName = "home" | "search" | "map" | "chat" | "my";

interface BottomNavigationProps {
  activeTab?: TabName;
}

const TABS: {
  name: TabName;
  icon: typeof HomeIcon;
  label: string;
}[] = [
  { name: "home", icon: HomeIcon, label: "홈" },
  { name: "search", icon: SearchTabIcon, label: "검색" },
  { name: "map", icon: MapIcon, label: "지도" },
  { name: "chat", icon: ChatIcon, label: "채팅" },
  { name: "my", icon: UserIcon, label: "마이" },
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
        const IconComponent = tab.icon;

        return (
          <Pressable
            key={tab.name}
            style={styles.tab}
            onPress={() => handleTabPress(tab.name)}
            accessibilityRole="button"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: isActive }}
          >
            <IconComponent width={23} height={23} />
            {isActive && <View style={styles.activeDot} />}
          </Pressable>
        );
      })}
    </View>
  );
}

// 홈 화면(home.tsx)의 하단 바와 같은 크기·색이다.
const styles = StyleSheet.create({
  container: {
    height: 64,
    marginBottom: -8,
    paddingHorizontal: 8,
    borderRadius: 35,
    backgroundColor: "#111111",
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

  activeDot: {
    position: "absolute",
    bottom: 4,
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#FFFFFF",
  },
});
