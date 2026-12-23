import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "@/constants/theme";
import { useSession } from "@/stores/session";

/** 탐색 화면 위의 모임 / 클럽 전환 (피그마 클럽 01) */
export function ExploreTabs({ active }: { active: "meetings" | "clubs" }) {
  const loggedIn = useSession((s) => s.isLoggedIn);

  const open = (tab: "meetings" | "clubs") => {
    if (tab === active) return;
    if (tab === "clubs") router.replace("/clubs");
    else router.replace(loggedIn ? "/explore" : "/unUser/explore");
  };

  return (
    <View style={styles.wrap} accessibilityRole="tablist">
      {(
        [
          ["meetings", "모임"],
          ["clubs", "클럽"],
        ] as const
      ).map(([tab, label]) => {
        const selected = tab === active;
        return (
          <Pressable
            key={tab}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={[styles.tab, selected && styles.selected]}
            onPress={() => open(tab)}
          >
            <Text style={[styles.text, selected && styles.selectedText]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 4,
    marginBottom: 12,
  },
  tab: {
    flex: 1,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  selected: { backgroundColor: colors.text },
  text: { fontSize: 13, fontWeight: "600", color: colors.subText },
  selectedText: { color: colors.white, fontWeight: "700" },
});
