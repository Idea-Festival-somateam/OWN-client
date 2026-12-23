import { useSportOptions } from "@/api/usePosts";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { saveSports } from "@/api/auth";
import { toApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { Chip } from "@/components/Chip";
import { SportIcon } from "@/components/icons";
import { Screen } from "@/components/Screen";
import { LEVELS } from "@/constants/options";
import { colors } from "@/constants/theme";
import { useSession } from "@/stores/session";
import { finishOnboarding } from "@/utils/finishOnboarding";
import type { Level, Sport } from "@/types/user";

export default function Sports() {
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const { options: SPORTS, isError } = useSportOptions();
  const [levels, setLevels] = useState<Partial<Record<Sport, Level | null>>>(
    {},
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isLoggedIn) return <Redirect href="/" />;

  const selected = SPORTS.filter((s) => s.code in levels);
  const complete =
    selected.length > 0 &&
    selected.length <= 5 &&
    selected.every((s) => levels[s.code]);
  const next = () => router.push("/onboarding/regions");

  const toggle = (code: Sport) =>
    setLevels((prev) => {
      const copy = { ...prev };
      if (code in copy) delete copy[code];
      else copy[code] = null;
      return copy;
    });

  const submit = async () => {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      await saveSports(
        selected.map((s) => ({ sport: s.code, level: levels[s.code]! })),
      );
      next();
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen
      title="어떤 운동이 좋아요?"
      description="관심 운동을 최대 5개 선택하고 수준을 정해요. 나중에 바꿀 수 있어요."
      footer={
        <>
          {!!error && <Text style={styles.error}>{error}</Text>}
          <Button
            label="다음"
            onPress={submit}
            disabled={!complete}
            loading={loading}
          />
          <Button
            variant="text"
            label="나중에 설정할게요"
            onPress={finishOnboarding}
          />
        </>
      }
    >
      <View style={styles.grid}>
        {isError && <Text>운동 종목 조회에 실패했어요.</Text>}
        {SPORTS.map((s) => {
          const on = s.code in levels;
          return (
            <Pressable
              key={s.code}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => toggle(s.code)}
              style={[styles.card, on && styles.cardOn]}
            >
              <View style={styles.icon}>
                <SportIcon sport={s.code} size={28} color={colors.text} />
              </View>
              <Text style={[styles.name, styles.cardName]}>{s.label}</Text>
              {on && <Text style={styles.check}>✓</Text>}
            </Pressable>
          );
        })}
      </View>
      {selected.map((s) => (
        <View key={s.code} style={styles.levelGroup}>
          <Text style={styles.name}>{s.label} 수준</Text>
          <View style={styles.row}>
            {LEVELS.map((l) => (
              <Chip
                key={l.code}
                label={l.label}
                selected={levels[s.code] === l.code}
                onPress={() =>
                  setLevels((prev) => ({ ...prev, [s.code]: l.code }))
                }
              />
            ))}
          </View>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
  },
  card: {
    width: "48.5%",
    minHeight: 60,
    justifyContent: "center",
    paddingVertical: 16,
    // 아이콘과 ✓ 자리를 양쪽에 똑같이 비워서 이름이 항상 카드 가운데에 온다.
    paddingHorizontal: 46,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  cardOn: { backgroundColor: colors.selected },
  name: { fontSize: 14, color: colors.text },
  icon: { position: "absolute", left: 16 },
  cardName: { textAlign: "center" },
  check: {
    position: "absolute",
    right: 16,
    color: colors.text,
    fontWeight: "700",
  },
  levelGroup: { gap: 10 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  error: { color: colors.danger, fontSize: 13, textAlign: "center" },
});
