import { Redirect, router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { saveRegions } from "@/api/auth";
import { toApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { PinIcon, SearchIcon } from "@/components/icons";
import { Screen } from "@/components/Screen";
import { DONGS, REGIONS } from "@/constants/options";
import { colors } from "@/constants/theme";
import { useSession } from "@/stores/session";
import type { Region } from "@/types/user";

const guLabel = (code: Region) =>
  REGIONS.find((r) => r.code === code)?.label ?? "";

const normalize = (text: string) => text.replace(/\s/g, "").toLowerCase();

export default function Regions() {
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const keyword = normalize(query);

  const list = useMemo(() => {
    if (!keyword) return DONGS.filter((d) => d.recommended);
    return DONGS.filter((d) =>
      normalize(`광주광역시${guLabel(d.region)}${d.name}`).includes(keyword),
    );
  }, [keyword]);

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
      // 고른 동네를 소속 구 코드로 바꿔 중복 없이 저장한다.
      const regions = [
        ...new Set(
          DONGS.filter((d) => selected.includes(d.name)).map((d) => d.region),
        ),
      ];
      await saveRegions(regions);
      finish();
    } catch (e) {
      setError(toApiError(e).message);
      setLoading(false);
    }
  };

  const toggle = (name: string) =>
    setSelected((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name],
    );

  return (
    <Screen
      back
      title="어느 동네에서 운동할까요?"
      description="활동 지역만 공개해요. 나중에 설정해도 돼요."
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
      <View style={styles.search}>
        <SearchIcon size={22} />
        <TextInput
          accessibilityLabel="지역 검색"
          placeholder="지역 이름을 검색해 주세요"
          placeholderTextColor="#9AA0A8"
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          style={styles.searchInput}
        />
        {!!query && (
          <Pressable
            accessibilityLabel="검색어 지우기"
            onPress={() => setQuery("")}
            hitSlop={8}
          >
            <Text style={styles.clear}>✕</Text>
          </Pressable>
        )}
      </View>

      <Text style={styles.section}>{keyword ? "검색 결과" : "추천 지역"}</Text>

      {list.length === 0 ? (
        <Text style={styles.empty}>찾는 지역이 없어요.</Text>
      ) : (
        <View>
          {list.map((d) => {
            const on = selected.includes(d.name);
            return (
              <Pressable
                key={d.name}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => toggle(d.name)}
                style={styles.row}
              >
                <PinIcon size={24} color={on ? colors.accent : "#6B7280"} />
                <Text style={styles.name}>
                  광주광역시 {guLabel(d.region)} {d.name}
                </Text>
                <Text style={[styles.check, on && styles.checked]}>✓</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 54,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: "#F4F5F7",
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.text, padding: 0 },
  clear: { fontSize: 14, color: "#9AA0A8" },
  section: {
    marginTop: 28,
    marginBottom: 4,
    fontSize: 17,
    fontWeight: "700",
    color: colors.text,
  },
  empty: { paddingVertical: 32, textAlign: "center", color: "#9AA0A8" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  name: { flex: 1, fontSize: 15, color: colors.text },
  check: { fontSize: 18, fontWeight: "900", color: colors.line },
  checked: { color: colors.accent },
  error: { color: colors.danger, fontSize: 13, textAlign: "center" },
});
