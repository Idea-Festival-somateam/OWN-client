import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { toApiError } from "@/api/client";
import { getMyProfile, updateVisibility } from "@/api/profile";
import { ListStatus } from "@/components/ListStatus";
import {
  SettingsButton,
  SettingsScreen,
  settingsColors,
} from "@/components/SettingsLayout";
import { colors } from "@/constants/theme";
import { showAlert } from "@/utils/dialog";

// 닉네임·한 줄 소개·관심 운동은 서버에서 항상 공개되고, 활동 지역만 숨길 수 있다.
// 성별·나이대 공개는 프로필 수정 화면에서 바꾼다.
const ALWAYS_PUBLIC = ["닉네임", "한 줄 소개", "관심 운동"];

const OPTIONS = [
  { label: "구·동 단위", value: true },
  { label: "비공개", value: false },
];

export default function PrivacySettingsScreen() {
  const cache = useQueryClient();
  const me = useQuery({ queryKey: ["me"], queryFn: getMyProfile });
  const [change, setChange] = useState<boolean>();
  const [open, setOpen] = useState(false);
  const save = useMutation({
    mutationFn: updateVisibility,
    onSuccess: () => {
      void cache.invalidateQueries({ queryKey: ["me"] });
      router.back();
    },
  });

  const regionPublic = change ?? me.data?.regionPublic;

  return (
    <SettingsScreen
      gap={38}
      title="개인정보 공개 설정"
      description="운동 메이트에게 보이는 정보를 관리해요."
      footer={
        me.data && (
          <>
            {save.isError && (
              <Text style={styles.error}>{toApiError(save.error).message}</Text>
            )}
            <SettingsButton
              label="공개 설정 저장"
              loading={save.isPending}
              onPress={() => save.mutate({ regionPublic })}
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
            {ALWAYS_PUBLIC.map((title) => (
              <Pressable
                key={title}
                accessibilityRole="button"
                accessibilityLabel={`${title} 공개`}
                style={[styles.item, styles.row]}
                onPress={() =>
                  showAlert(title, "운동 메이트에게 항상 공개되는 정보예요.")
                }
              >
                <Text style={styles.label}>{title}</Text>
                <Text style={styles.value}>공개 ▾</Text>
              </Pressable>
            ))}
            <View style={styles.item}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`활동 지역 ${regionPublic ? "구·동 단위" : "비공개"}`}
                aria-expanded={open}
                style={styles.row}
                onPress={() => setOpen(!open)}
              >
                <Text style={styles.label}>활동 지역</Text>
                <Text style={styles.value}>
                  {regionPublic ? "구·동 단위" : "비공개"} {open ? "▴" : "▾"}
                </Text>
              </Pressable>
              {open && (
                <View style={styles.options}>
                  {OPTIONS.map(({ label, value }) => {
                    const selected = value === regionPublic;
                    return (
                      <Pressable
                        key={label}
                        accessibilityRole="radio"
                        aria-checked={selected}
                        style={[styles.option, selected && styles.selected]}
                        onPress={() => {
                          setChange(value);
                          setOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.optionLabel,
                            selected && styles.selectedLabel,
                          ]}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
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
    </SettingsScreen>
  );
}

const styles = StyleSheet.create({
  notice: {
    height: 65,
    marginBottom: 39,
    paddingTop: 12,
    paddingHorizontal: 14,
    borderRadius: 15,
    backgroundColor: settingsColors.soft,
  },
  noticeText: { fontSize: 12, fontWeight: "700", color: settingsColors.text },
  heading: {
    fontSize: 14.7,
    lineHeight: 21,
    fontWeight: "700",
    color: settingsColors.text,
  },
  item: { borderBottomWidth: 1, borderBottomColor: settingsColors.line },
  row: {
    height: 66,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: { fontSize: 13, color: settingsColors.text },
  value: { fontSize: 12, color: settingsColors.subText },
  options: { flexDirection: "row", gap: 8, paddingBottom: 14 },
  option: {
    flex: 1,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
    backgroundColor: colors.surface,
  },
  selected: { backgroundColor: colors.text },
  optionLabel: { fontSize: 13, color: settingsColors.text },
  selectedLabel: { fontWeight: "500", color: colors.white },
  sub: { marginTop: 41, fontSize: 11, color: settingsColors.subText },
  error: {
    marginBottom: 8,
    fontSize: 12,
    color: colors.danger,
    textAlign: "center",
  },
});
