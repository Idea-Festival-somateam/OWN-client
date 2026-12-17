import { Redirect, router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { saveRegions } from "@/api/auth";
import { toApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { REGIONS } from "@/constants/options";
import { colors } from "@/constants/theme";
import { useSession } from "@/stores/session";
import type { Region } from "@/types/user";

export default function Regions() {
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const [selected, setSelected] = useState<Region[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isLoggedIn) return <Redirect href="/" />;

  const finish = () => {
    if (router.canDismiss()) router.dismissAll();
    router.replace("/home");
  };

  const submit = async () => {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      await saveRegions(selected);
      finish();
    } catch (e) {
      setError(toApiError(e).message);
      setLoading(false);
    }
  };

  return (
    <Screen
      back
      title="어느 동네에서 운동할까요?"
      description="활동 지역만 공개해요. 여러 곳을 고를 수 있어요."
      footer={
        <>
          {!!error && <Text style={styles.error}>{error}</Text>}
          <Button
            label="이 지역으로 시작하기"
            onPress={submit}
            disabled={selected.length === 0}
            loading={loading}
          />
          <Button variant="text" label="지금은 건너뛰기" onPress={finish} />
        </>
      }
    >
      <View>
        {REGIONS.map((r) => {
          const on = selected.includes(r.code);
          return (
            <Pressable
              key={r.code}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              onPress={() =>
                setSelected((list) => (on ? list.filter((c) => c !== r.code) : [...list, r.code]))
              }
              style={styles.row}
            >
              <Text style={styles.name}>광주광역시 {r.label}</Text>
              <Text style={[styles.check, on && styles.checked]}>✓</Text>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  name: { fontSize: 15, color: colors.text },
  check: { fontSize: 18, fontWeight: "900", color: colors.line },
  checked: { color: colors.accent },
  error: { color: colors.danger, fontSize: 13, textAlign: "center" },
});
