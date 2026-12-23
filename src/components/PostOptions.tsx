import { LEVELS } from "@/constants/options";

import { Pressable, Text, View, StyleSheet } from "react-native";
import { usePostingClubs, type PostingClub } from "@/api/postClubs";
import { sportLabel } from "@/utils/post";
import type { PostSummary } from "@/types/meeting";

export function Choices<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        {options.map(([id, text]) => (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityState={{ checked: value === id }}
            onPress={() => onChange(id)}
            style={[styles.chip, value === id && styles.active]}
          >
            <Text style={value === id ? styles.highlight : styles.normal}>
              {text}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function PostIdentity({
  club,
  onChange,
  show,
  setShow,
}: {
  show: boolean;
  setShow: (v: boolean) => void;
  club: PostingClub | null;
  onChange: (club: PostingClub | null) => void;
}) {
  const clubs = usePostingClubs(show);
  return (
    <>
      <Choices
        label="누구 이름으로 쓸까요?"
        value={show ? "club" : "me"}
        options={[
          ["me", "내 이름"],
          ["club", "클럽 이름"],
        ]}
        onChange={(v) => {
          setShow(v === "club");
          if (v === "me") onChange(null);
        }}
      />
      {show && (
        <View style={styles.group}>
          <Text>클럽장이나 운영진인 클럽만 고를 수 있어요.</Text>
          {clubs.isPending ? (
            <Text>클럽을 불러오고 있어요.</Text>
          ) : clubs.isError ? (
            <Pressable onPress={() => clubs.refetch()}>
              <Text style={styles.highlight}>
                클럽을 불러오지 못했어요. 다시 시도
              </Text>
            </Pressable>
          ) : !clubs.data.length ? (
            <Text>선택할 수 있는 클럽이 없어요.</Text>
          ) : (
            <Choices
              label="클럽 선택"
              value={String(club?.clubId ?? "")}
              options={clubs.data.map(
                (c) =>
                  [
                    String(c.clubId),
                    c.name + " · " + sportLabel(c.sport, c.sportOther),
                  ] as const,
              )}
              onChange={(id) =>
                onChange(
                  clubs.data.find((c) => String(c.clubId) === id) ?? null,
                )
              }
            />
          )}
        </View>
      )}
    </>
  );
}

export function PostInfo({
  post,
  detail = false,
}: {
  post?: PostSummary;
  detail?: boolean;
}) {
  if (!post) return null;
  const { club, joinScope, conditions: c } = post;
  const range = [...new Set([c.levelMin, c.levelMax])]
    .map((code) => LEVELS.find((item) => item.code === code)?.label)
    .filter(Boolean)
    .join("~");
  const info = [
    club?.name ?? (joinScope ? "해체된 클럽" : null),
    joinScope === "MEMBERS_ONLY" ? "멤버만" : null,
    detail && c.attendanceRateMin
      ? "출석률 " + c.attendanceRateMin + "% 이상"
      : null,
    detail &&
    range &&
    (c.levelBasis === "OWN_LEVEL" || joinScope || c.attendanceRateMin)
      ? (c.levelBasis === "OWN_LEVEL" ? "OWN 등급 " : "본인 수준 ") + range
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return info ? <Text style={styles.highlight}>{info}</Text> : null;
}

const styles = StyleSheet.create({
  group: { gap: 10, marginBottom: 20 },
  label: { fontSize: 16, fontWeight: "600", color: "#222" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: "center",
    maxWidth: "100%",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#EAECEF",
  },
  active: { borderColor: "#F37448", backgroundColor: "#FFF7F3" },
  highlight: { color: "#B94620", fontWeight: "600", fontSize: 14 },
  normal: { color: "#555B66", fontSize: 14 },
});
