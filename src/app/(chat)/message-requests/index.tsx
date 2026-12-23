import { useInfiniteQuery } from "@tanstack/react-query";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { getReceivedRequests } from "@/api/messageRequests";
import { Button } from "@/components/Button";
import { ListStatus } from "@/components/ListStatus";
import { PersonRow } from "@/components/PersonRow";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useRefetchOnFocus } from "@/hooks/usePosts";
import { useSession } from "@/stores/session";
import { timeAgo } from "@/utils/chatTime";

/** 받은 메시지 요청함 (피그마 100, 거절한 뒤에는 103) */
export default function MessageRequestsScreen() {
  const { rejected } = useLocalSearchParams<{ rejected?: string }>();
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const list = useInfiniteQuery({
    queryKey: ["message-requests", "received"],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => getReceivedRequests(pageParam),
    getNextPageParam: (page) => (page.hasNext ? page.nextCursor : null),
    enabled: isLoggedIn,
  });
  useRefetchOnFocus(list.refetch);

  if (!isLoggedIn) {
    return (
      <Redirect
        href={{
          pathname: "/login-required",
          params: { returnTo: "/message-requests" },
        }}
      />
    );
  }

  const requests = list.data?.pages.flatMap((page) => page.content) ?? [];

  return (
    <Screen
      back
      title="메시지 요청"
      description="요청을 수락해야 상대방과 대화할 수 있어요."
    >
      <View>
        <Text style={styles.heading}>
          받은 요청{" "}
          {list.data && `${requests.length}${list.hasNextPage ? "+" : ""}`}
        </Text>
        {requests.length === 0 && (
          <ListStatus
            loading={list.isPending}
            error={list.error}
            emptyText="받은 메시지 요청이 없어요."
            onRetry={list.refetch}
          />
        )}
        {requests.map((r) => (
          <PersonRow
            key={r.requestId}
            person={r.sender}
            description={r.content}
            descriptionLines={1}
            onPress={() => router.push(`/message-requests/${r.requestId}`)}
          >
            <Text style={styles.time}>{timeAgo(r.createdAt)}</Text>
          </PersonRow>
        ))}
        {list.hasNextPage && (
          <Button
            variant="text"
            label={list.isFetchNextPageError ? "다시 시도" : "더 보기"}
            loading={list.isFetchingNextPage}
            onPress={() => list.fetchNextPage()}
          />
        )}
      </View>
      {(rejected || requests.length > 0) && (
        <View style={styles.box}>
          <Text style={styles.boxText}>
            {rejected
              ? "요청을 거절했어요. 상대방에게 따로 알리지 않아요."
              : "모르는 사람이 보낸 요청은\n수락하기 전에 충분히 확인해 주세요."}
          </Text>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    marginBottom: 8,
    fontSize: 16,
    fontWeight: "800",
    color: colors.text,
  },
  time: { fontSize: 11, color: colors.subText },
  box: { padding: 18, borderRadius: 16, backgroundColor: colors.surface },
  boxText: { fontSize: 12, lineHeight: 18, color: colors.subText },
});
