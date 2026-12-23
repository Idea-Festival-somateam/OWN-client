import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { toApiError } from "@/api/client";
import { getMyProfile, updateVisibility } from "@/api/profile";
import { Button } from "@/components/Button";
import { ListStatus } from "@/components/ListStatus";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import type { Visibility } from "@/types/user";

// 서버가 공개 여부를 저장하는 항목은 이 셋이다. 닉네임·소개·운동은 항상 공개된다.
const ITEMS: { key: keyof Visibility; title: string }[] = [
  { key: "genderPublic", title: "성별" },
  { key: "agePublic", title: "나이대" },
  { key: "regionPublic", title: "활동 지역" },
];

const OPTIONS = [
  { label: "공개", value: true },
  { label: "비공개", value: false },
];

export default function PrivacySettingsScreen() {
  const cache = useQueryClient();
  const me = useQuery({ queryKey: ["me"], queryFn: getMyProfile });
  const [changes, setChanges] = useState<Partial<Visibility>>({});
  const [open, setOpen] = useState<keyof Visibility | null>(null);
  const save = useMutation({
    mutationFn: updateVisibility,
    onSuccess: () => {
      void cache.invalidateQueries({ queryKey: ["me"] });
      router.back();
    },
  });

  return (
    <Screen
      back
      title="개인정보 공개 설정"
      description="운동 메이트에게 보이는 정보를 관리해요."
      footer={
        me.data && (
          <>
            {save.isError && (
              <Text style={styles.error}>{toApiError(save.error).message}</Text>
            )}
            <Button
              label="공개 설정 저장"
              loading={save.isPending}
              onPress={() => save.mutate(changes)}
            />
          </>
        )
      }
    >
      <View style={styles.notice}>
        <Text style={styles.noticeText}>
          현재 위치는 다른 회원에게 공개되지 않아요.
        </Text>
      </View>
      {me.data ? (
        <>
          <View>
            <Text style={styles.heading}>프로필 공개</Text>
            {ITEMS.map(({ key, title }) => {
              const value = changes[key] ?? me.data[key];
              const expanded = open === key;
              return (
                <View key={key} style={styles.item}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${title} ${value ? "공개" : "비공개"}`}
                    accessibilityState={{ expanded }}
                    style={styles.row}
                    onPress={() => setOpen(expanded ? null : key)}
                  >
                    <Text style={styles.label}>{title}</Text>
                    <Text style={styles.value}>
                      {value ? "공개" : "비공개"} {expanded ? "▴" : "▾"}
                    </Text>
                  </Pressable>
                  {expanded && (
                    <View style={styles.options}>
                      {OPTIONS.map((option) => {
                        const selected = option.value === value;
                        return (
                          <Pressable
                            key={option.label}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: selected }}
                            style={[styles.option, selected && styles.selected]}
                            onPress={() => {
                              setChanges((p) => ({
                                ...p,
                                [key]: option.value,
                              }));
                              setOpen(null);
                            }}
                          >
                            <Text
                              style={[
                                styles.optionLabel,
                                selected && styles.selectedLabel,
                              ]}
                            >
                              {option.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
          <Text style={styles.sub}>
            정확한 주소와 실시간 위치는 프로필에 표시하지 않아요.
          </Text>
        </>
      ) : (
        <ListStatus
          loading={me.isPending}
          error={me.error}
          emptyText=""
          onRetry={me.refetch}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  notice: {
    padding: 16,
    borderRadius: 15,
    backgroundColor: colors.accentSoft,
  },
  noticeText: { fontSize: 12, fontWeight: "700", color: colors.text },
  heading: { fontSize: 15, fontWeight: "800", color: colors.text },
  item: { borderBottomWidth: 1, borderBottomColor: colors.line },
  row: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: { fontSize: 14, color: colors.text },
  value: { fontSize: 13, color: colors.subText },
  options: { flexDirection: "row", gap: 8, paddingBottom: 14 },
  option: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  selected: { backgroundColor: colors.text },
  optionLabel: { fontSize: 13, color: colors.text },
  selectedLabel: { fontWeight: "700", color: colors.white },
  sub: { fontSize: 12, color: colors.subText },
  error: { fontSize: 13, color: colors.danger, textAlign: "center" },
});
