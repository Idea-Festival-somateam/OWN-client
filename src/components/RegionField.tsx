import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { PickerSheet } from "@/components/PickerSheet";
import { SelectBox } from "@/components/SelectBox";
import { MAX_REGIONS } from "@/constants/options";
import { colors } from "@/constants/theme";
import { useRegions } from "@/hooks/useRegions";
import type { Region } from "@/types/user";
import { matchRegion } from "@/utils/matchRegion";

type Props = {
  value: Region | null;
  onChange: (code: Region) => void;
  // 주면 "고르지 않음"도 고를 수 있다. 이때 빈 문자열을 돌려준다.
  allLabel?: string;
};

const TIMEOUT_MS = 15000;
const normalize = (text: string) => text.replace(/\s/g, "");

// 현재 위치의 주소 조각들. 권한이 없으면 null
async function readAddress() {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) return null;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const position =
    (await Location.getLastKnownPositionAsync({ maxAge: 60000 })) ??
    (await Promise.race([
      Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), TIMEOUT_MS);
      }),
    ]).finally(() => clearTimeout(timer)));

  const [address] = await Location.reverseGeocodeAsync(position.coords);
  return address
    ? [
        address.formattedAddress,
        address.region,
        address.city,
        address.subregion,
        address.district,
        address.name,
      ]
    : [];
}

export function RegionField({ value, onChange, allLabel }: Props) {
  const { regions, labelOf, refetch } = useRegions();
  const [open, setOpen] = useState(false);

  return (
    <>
      <SelectBox
        icon="location-outline"
        value={value ? labelOf(value) : ""}
        placeholder={allLabel ?? "지역 선택하기"}
        onPress={() => {
          if (regions.length === 0) void refetch();
          setOpen(true);
        }}
      />

      <RegionSheet
        visible={open}
        selected={value ? [value] : []}
        allLabel={allLabel}
        onSelect={onChange}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

// 여러 곳 고르기. 고른 지역만 보여 주고 검색해서 더한다.
export function RegionMultiField({
  values,
  onChange,
}: {
  values: Region[];
  onChange: (codes: Region[]) => void;
}) {
  const { regions, labelOf, refetch } = useRegions();
  const [open, setOpen] = useState(false);
  const full = values.length >= MAX_REGIONS;

  return (
    <View style={styles.multi}>
      {values.length > 0 && (
        <View style={styles.chips}>
          {values.map((code) => (
            <Pressable
              key={code}
              style={styles.chip}
              onPress={() => onChange(values.filter((v) => v !== code))}
              accessibilityRole="button"
              accessibilityLabel={`${labelOf(code)} 빼기`}
            >
              <Text style={styles.chipText}>{labelOf(code)}</Text>
              <Ionicons name="close" size={16} color={colors.accent} />
            </Pressable>
          ))}
        </View>
      )}

      <SelectBox
        icon="add-circle-outline"
        value=""
        placeholder={
          full
            ? `지역은 최대 ${MAX_REGIONS}곳까지 고를 수 있어요`
            : `지역 추가 (${values.length}/${MAX_REGIONS})`
        }
        disabled={full}
        onPress={() => {
          if (regions.length === 0) void refetch();
          setOpen(true);
        }}
      />

      <RegionSheet
        visible={open}
        selected={values}
        onSelect={(code) => {
          if (!values.includes(code)) onChange([...values, code]);
        }}
        onClose={() => setOpen(false)}
      />
    </View>
  );
}

function RegionSheet({
  visible,
  selected,
  allLabel,
  onSelect,
  onClose,
}: {
  visible: boolean;
  selected: Region[];
  allLabel?: string;
  onSelect: (code: Region) => void;
  onClose: () => void;
}) {
  const { regions, isPending, refetch } = useRegions();
  const [query, setQuery] = useState("");
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState("");
  // 창을 닫은 뒤에 도착한 위치 결과는 버린다
  const request = useRef(0);

  const keyword = normalize(query);
  const results = regions.filter((r) => normalize(r.label).includes(keyword));

  const close = () => {
    request.current += 1;
    onClose();
    setQuery("");
    setMessage("");
    setLocating(false);
  };

  const select = (code: Region) => {
    onSelect(code);
    close();
  };

  const findByLocation = async () => {
    const current = ++request.current;
    setMessage("");
    setLocating(true);
    try {
      const address = await readAddress();
      if (current !== request.current) return;
      if (!address) {
        setMessage("위치 권한이 없어요. 설정에서 허용하거나 검색해 주세요.");
        return;
      }
      const found = matchRegion(regions, address);
      if (found) select(found.code);
      else setMessage("현재 위치의 지역을 찾지 못했어요. 검색해 주세요.");
    } catch {
      if (current === request.current) {
        setMessage("위치를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.");
      }
    } finally {
      if (current === request.current) setLocating(false);
    }
  };

  return (
    <PickerSheet visible={visible} title="활동 지역 선택" onClose={close}>
      {/* 웹은 좌표를 주소로 바꾸는 기능이 없다 */}
      {Platform.OS !== "web" && (
        <Pressable
          style={styles.gps}
          onPress={findByLocation}
          disabled={locating || regions.length === 0}
          accessibilityRole="button"
          accessibilityState={{ busy: locating }}
        >
          {locating ? (
            <ActivityIndicator color={colors.accent} />
          ) : (
            <Ionicons name="locate" size={18} color={colors.accent} />
          )}
          <Text style={styles.gpsText}>
            {locating ? "위치 확인 중" : "현재 위치로 찾기"}
          </Text>
        </Pressable>
      )}
      {!!message && <Text style={styles.message}>{message}</Text>}

      <View style={styles.search}>
        <Ionicons name="search-outline" size={20} color={colors.subText} />
        <TextInput
          style={styles.input}
          value={query}
          onChangeText={setQuery}
          placeholder="지역 검색 (예: 광주 서구, 수원)"
          placeholderTextColor={colors.placeholder}
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="지역 검색"
        />
        {!!query && (
          <Pressable
            onPress={() => setQuery("")}
            hitSlop={10}
            accessibilityLabel="검색어 지우기"
          >
            <Ionicons
              name="close-circle"
              size={20}
              color={colors.placeholder}
            />
          </Pressable>
        )}
      </View>

      <FlatList
        style={styles.list}
        data={results}
        keyExtractor={(item) => item.code}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          allLabel && !keyword ? (
            <Pressable
              style={styles.row}
              onPress={() => select("")}
              accessibilityRole="button"
              accessibilityState={{ selected: selected.length === 0 }}
            >
              <Text
                style={[
                  styles.text,
                  selected.length === 0 && styles.selectedText,
                ]}
              >
                {allLabel}
              </Text>
              {selected.length === 0 && (
                <Ionicons name="checkmark" size={20} color={colors.accent} />
              )}
            </Pressable>
          ) : undefined
        }
        renderItem={({ item }) => {
          const chosen = selected.includes(item.code);
          return (
            <Pressable
              style={styles.row}
              onPress={() => select(item.code)}
              accessibilityRole="button"
              accessibilityState={{ selected: chosen }}
            >
              <Text style={[styles.text, chosen && styles.selectedText]}>
                {item.label}
              </Text>
              {chosen && (
                <Ionicons name="checkmark" size={20} color={colors.accent} />
              )}
            </Pressable>
          );
        }}
        ListEmptyComponent={
          regions.length > 0 ? (
            <Text style={styles.empty}>검색 결과가 없어요.</Text>
          ) : isPending ? (
            <ActivityIndicator style={styles.empty} color={colors.accent} />
          ) : (
            <Pressable onPress={() => void refetch()}>
              <Text style={styles.empty}>
                지역을 불러오지 못했어요. 눌러서 다시 시도
              </Text>
            </Pressable>
          )
        }
      />
    </PickerSheet>
  );
}

const styles = StyleSheet.create({
  multi: { width: "100%", gap: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  chipText: { fontSize: 14, fontWeight: "600", color: colors.text },
  gps: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
    marginBottom: 10,
  },
  gpsText: { fontSize: 15, fontWeight: "700", color: colors.accent },
  message: { fontSize: 13, color: colors.danger, marginBottom: 10 },
  search: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  input: { flex: 1, fontSize: 15, color: colors.text, paddingVertical: 8 },
  list: { height: 320, flexShrink: 1, marginTop: 6 },
  row: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  text: { fontSize: 15, color: colors.text },
  selectedText: { fontWeight: "700", color: colors.accent },
  empty: {
    marginTop: 24,
    textAlign: "center",
    fontSize: 14,
    color: colors.subText,
  },
});
