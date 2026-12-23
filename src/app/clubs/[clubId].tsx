import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { getClub } from "@/api/clubs";
import { toApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { ClubThumbnail, joinTypeLabel } from "@/components/ClubCard";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useRegions } from "@/hooks/useRegions";
import { useSession } from "@/stores/session";
import { sportLabel } from "@/utils/post";
import { canEditClub } from "@/utils/clubForm";

/** 클럽 상세 (피그마 클럽 07~13) */
export default function ClubDetailScreen() {
  const { clubId } = useLocalSearchParams<{ clubId: string }>();
  const id = Number(clubId);
  const generation = useSession((s) => s.generation);
  const loggedIn = useSession((s) => s.isLoggedIn);
  const { labelOf } = useRegions();
  const club = useQuery({
    queryKey: ["club", id, generation],
    queryFn: () => getClub(id),
    enabled: Number.isSafeInteger(id) && id > 0,
    retry: false,
  });
  const data = club.data;

  return (
    <Screen back footer={loggedIn && data && canEditClub(data.myRole) ? (
      <Button label="클럽 정보 수정" onPress={() => router.push(`/clubs/${id}/edit`)} />
    ) : undefined}>
      {club.isPending && <ActivityIndicator style={styles.loading} />}
      {club.isError && (
        <View style={styles.error}>
          <Text style={styles.errorText}>
            {toApiError(club.error).message}
          </Text>
          <Button label="다시 시도" onPress={() => club.refetch()} />
        </View>
      )}
      {data && (
        <View>
          <ClubThumbnail club={data} size={88} />
          <Text style={styles.name}>{data.name}</Text>
          <Text style={styles.meta}>
            {[sportLabel(data.sport, data.sportOther), labelOf(data.region)]
              .filter(Boolean)
              .join(" · ")}
          </Text>

          <View style={styles.stats}>
            <Stat
              label="인원"
              value={`${data.memberCount} / ${data.capacity}명`}
            />
            <Stat label="가입 방식" value={joinTypeLabel(data)} />
            <Stat label="클럽장" value={data.leader.nickname} />
          </View>

          <Text style={styles.heading}>소개</Text>
          <Text style={styles.description}>
            {data.description || "아직 소개가 없어요."}
          </Text>
        </View>
      )}
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: 40 },
  error: { gap: 12, marginTop: 24 },
  errorText: { fontSize: 14, color: colors.text },
  name: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.text,
    marginTop: 18,
  },
  meta: { fontSize: 13, color: colors.subText, marginTop: 6 },
  stats: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingVertical: 16,
    marginTop: 20,
  },
  stat: { flex: 1, alignItems: "center", gap: 6, paddingHorizontal: 6 },
  statLabel: { fontSize: 11, color: colors.subText },
  statValue: { fontSize: 14, fontWeight: "700", color: colors.text },
  heading: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.text,
    marginTop: 28,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.text,
    marginTop: 10,
  },
});
