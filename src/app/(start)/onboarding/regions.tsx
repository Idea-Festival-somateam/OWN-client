import { Redirect, router } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { saveRegions } from "@/api/auth";
import { toApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { PinIcon, SearchIcon } from "@/components/icons";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useRegions } from "@/hooks/useRegions";
import { useSession } from "@/stores/session";
import type { Region } from "@/types/user";

// 서버가 한 사람에게 받는 지역은 최대 5개다.
// 활동 지역은 3개까지 (PRD BR-17)
const MAX_REGIONS = 3;
// 검색어가 없을 때 보여 줄 개수. 지역이 많아져도 화면이 무거워지지 않게 한다.
const SHOWN_WITHOUT_QUERY = 30;

const normalize = (text: string) => text.replace(/\s/g, "").toLowerCase();

export default function Regions() {
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const {
    regions,
    labelOf,
    isPending,
    isError,
    error: loadError,
    refetch,
  } = useRegions();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Region[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const keyword = normalize(query);

  const list = useMemo(() => {
    if (!keyword) return regions.slice(0, SHOWN_WITHOUT_QUERY);
    return regions.filter((r) => normalize(r.label).includes(keyword));
  }, [regions, keyword]);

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

  const toggle = (code: Region) => {
    setError("");
    if (selected.includes(code)) {
      setSelected(selected.filter((c) => c !== code));
    } else if (selected.length >= MAX_REGIONS) {
      setError(`지역은 최대 ${MAX_REGIONS}개까지 고를 수 있어요.`);
    } else {
      setSelected([...selected, code]);
    }
  };

  return (
    <Screen
      back
      title="어느 지역에서 운동할까요?"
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

      {selected.length > 0 && (
        <Text style={styles.selected}>
          선택한 지역 ({selected.length}/{MAX_REGIONS}):{" "}
          {selected.map(labelOf).join(", ")}
        </Text>
      )}

      <Text style={styles.section}>{keyword ? "검색 결과" : "지역"}</Text>

      {isPending ? (
        <ActivityIndicator style={styles.empty} />
      ) : isError ? (
        <View>
          <Text style={styles.empty}>{toApiError(loadError).message}</Text>
          <Button variant="text" label="다시 시도" onPress={() => refetch()} />
        </View>
      ) : list.length === 0 ? (
        <Text style={styles.empty}>찾는 지역이 없어요.</Text>
      ) : (
        <View>
          {list.map((r) => {
            const on = selected.includes(r.code);
            return (
              <Pressable
                key={r.code}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => toggle(r.code)}
                style={styles.row}
              >
                <PinIcon size={24} color={on ? colors.accent : "#6B7280"} />
                <Text style={styles.name}>{r.label}</Text>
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
  selected: { marginTop: 14, fontSize: 13, color: colors.subText },
  section: {
    marginTop: 20,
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
