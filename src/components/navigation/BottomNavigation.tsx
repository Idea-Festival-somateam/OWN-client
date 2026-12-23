import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Pressable, StyleSheet, View } from "react-native";

import { useSession } from "@/stores/session";
import ChatIcon from "../../../image/Icon chat.svg";
import HomeIcon from "../../../image/Icon home.svg";
import MapIcon from "../../../image/Icon map.svg";
import SearchTabIcon from "../../../image/Icon search.svg";
import UserIcon from "../../../image/Icon user.svg";

type TabName = "home" | "search" | "map" | "chat" | "my";

interface BottomNavigationProps {
  activeTab?: TabName;
  floating?: boolean;
}

const TABS: {
  name: TabName;
  icon: typeof HomeIcon;
  label: string;
}[] = [
  { name: "home", icon: HomeIcon, label: "홈" },
  { name: "search", icon: SearchTabIcon, label: "탐색" },
  { name: "map", icon: MapIcon, label: "지도" },
  { name: "chat", icon: ChatIcon, label: "채팅" },
  { name: "my", icon: UserIcon, label: "내 프로필" },
];

export default function BottomNavigation({
  activeTab,
  floating = false,
}: BottomNavigationProps) {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const loggedIn = useSession((s) => s.isLoggedIn);

  const handleTabPress = (tab: TabName) => {
    if (tab === activeTab) return;

    if (!loggedIn && (tab === "chat" || tab === "my")) {
      router.push({
        pathname: "/login-required",
        params: { returnTo: tab === "chat" ? "/chats" : "/profile" },
      });
      return;
    }

    switch (tab) {
      case "home":
        router.dismissTo(loggedIn ? "/home" : "/unUser/home");
        break;
      case "search":
        router.dismissTo(loggedIn ? "/explore" : "/unUser/explore");
        break;
      case "map":
        router.dismissTo("/map");
        break;
      case "chat":
        router.dismissTo("/chats");
        break;
      case "my":
        router.dismissTo("/profile");
        break;
    }
  };

  return (
    <View
      style={[
        styles.container,
        floating && styles.floating,
        floating && { bottom: Math.max(bottom, 6) },
      ]}
    >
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

  floating: {
    position: "absolute",
    left: 24,
    right: 24,
    marginBottom: 0,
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
