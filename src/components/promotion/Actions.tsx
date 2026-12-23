import { Pressable, Switch, Text, View, StyleSheet } from "react-native";
import { router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getPromotion, setAuto } from "@/api/promotion";
import { isNetworkError, toApiError } from "@/api/client";
import { useSession } from "@/stores/session";
import { canExtend, canPromote } from "@/utils/promotion";
import type { PostDetail } from "@/types/meeting";
import { colors } from "@/constants/theme";

export function usePromotion(id: number, enabled: boolean) {
  const generation = useSession((s) => s.generation);
  const key = ["promotion", id, generation];
  const query = useQuery({
    queryKey: key,
    queryFn: () => getPromotion(id),
    enabled,
    retry: false,
  });
  return { key, query };
}
export function PromotionActions({
  post,
  manager,
  role,
}: {
  post: PostDetail;
  manager: boolean;
  role?: string;
}) {
  const id = post.postId;
  const extend = manager && canExtend(post);
  const promote = canPromote(post, role);
  const { key, query } = usePromotion(id, promote);
  const client = useQueryClient();
  const auto = useMutation({
    mutationFn: (enabled: boolean) => setAuto(id, enabled),
    onSuccess: (data) => client.setQueryData(key, data),
    onError: () => void query.refetch(),
  });
  const status = query.data;
  const sent = !!status?.sent;
  const open = post.status === "OPEN";
  function go(step: string) {
    router.push({
      pathname: "/meetings/manage/promotion",
      params: { postId: String(id), step },
    });
  }
  if (!extend && !promote) return null;
  return (
    <View>
      {extend && (
        <Pressable style={s.line} onPress={() => go("extend")}>
          <Text>모집 연장</Text>
          <Text>›</Text>
        </Pressable>
      )}
      {promote && (
        <>
          {query.isError && !(status && isNetworkError(query.error)) ? (
            <Pressable onPress={() => query.refetch()} style={s.line}>
              <Text>홍보 상태를 불러오지 못했어요 · 다시 시도</Text>
            </Pressable>
          ) : (
            status && (
              <>
                {(open || sent) && (
                  <Pressable
                    style={s.line}
                    disabled={sent || auto.isPending}
                    onPress={() => go("audience")}
                  >
                    <Text>홍보하기</Text>
                    <Text style={sent ? s.note : undefined}>
                      {sent ? "이미 보내서 다시 보낼 수 없어요" : "›"}
                    </Text>
                  </Pressable>
                )}
                {(open || status.autoEnabled) && (
                  <View style={s.line}>
                    <View style={{ flex: 1 }}>
                      <Text>자동 홍보</Text>
                      <Text style={s.note}>
                        {sent
                          ? "이미 보내서 추가 발송되지 않아요."
                          : "마감 24시간 전 인원이 절반보다 적으면 가능한 모든 대상에게 자동으로 보내요."}
                      </Text>
                    </View>
                    <Switch
                      accessibilityLabel="자동 홍보"
                      disabled={
                        auto.isPending ||
                        (!status.autoEnabled && (sent || !open))
                      }
                      value={status.autoEnabled}
                      onValueChange={(v) => auto.mutate(v)}
                      trackColor={{ true: colors.text }}
                    />
                  </View>
                )}
              </>
            )
          )}
          {auto.error && (
            <Text style={s.note}>{toApiError(auto.error).message}</Text>
          )}
        </>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  line: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 52,
    paddingVertical: 10,
    gap: 10,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  note: { fontSize: 12, color: "#687282", marginTop: 4, flexShrink: 1 },
});
