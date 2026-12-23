import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { ApiError, toApiError } from "@/api/client";
import {
  acceptMessageRequest,
  getMessageRequest,
  rejectMessageRequest,
  type MessageRequest,
} from "@/api/messageRequests";
import { getMyProfile } from "@/api/profile";
import { Button } from "@/components/Button";
import { PairButton } from "@/components/PairButton";
import { Avatar } from "@/components/ProfileView";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useSession } from "@/stores/session";
import { timeAgo } from "@/utils/chatTime";

const STATUS: Record<MessageRequest["status"], string> = {
  PENDING: "수락하기 전에는 상대방과 메시지를 주고받을 수 없어요.",
  ACCEPTED: "수락한 요청이에요.",
  REJECTED: "거절한 요청이에요.",
  EXPIRED: "7일이 지나서 만료된 요청이에요.",
};

/** 받은 메시지 요청 하나. 수락하면 1:1 방으로 간다 (피그마 101) */
export default function MessageRequestScreen() {
  const { requestId } = useLocalSearchParams<{ requestId: string }>();
  const id = Number(requestId);
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const queryClient = useQueryClient();
  const me = useQuery({
    queryKey: ["me"],
    queryFn: getMyProfile,
    enabled: isLoggedIn,
  });
  const request = useQuery({
    queryKey: ["message-requests", id],
    queryFn: () => getMessageRequest(id),
    enabled: isLoggedIn && Number.isInteger(id),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["message-requests"] });
    queryClient.invalidateQueries({ queryKey: ["rooms"] });
  };
  const accept = useMutation({
    mutationFn: () => acceptMessageRequest(id),
    onSuccess: (roomId) => router.replace(`/chats/${roomId}`),
    onSettled: refresh,
  });
  const reject = useMutation({
    mutationFn: () => rejectMessageRequest(id),
    onSuccess: () =>
      router.dismissTo({
        pathname: "/message-requests",
        params: { rejected: "yes" },
      }),
    onSettled: refresh,
  });

  if (!isLoggedIn) {
    return (
      <Redirect
        href={{
          pathname: "/login-required",
          params: { returnTo: `/message-requests/${requestId}` },
        }}
      />
    );
  }

  const data = request.data;
  const busy = accept.isPending || reject.isPending;
  const error = accept.error ?? reject.error;
  const mine = !!data && data.sender.userId === me.data?.userId;
  const person = mine ? data.receiver : data?.sender;
  const loadError = Number.isInteger(id)
    ? request.error
    : new ApiError("REQUEST_NOT_FOUND", "메시지 요청을 찾을 수 없어요.");

  return (
    <Screen
      back
      title="메시지 요청"
      footer={
        data &&
        me.data && (
          <>
            {!!error && (
              <Text style={styles.error}>{toApiError(error).message}</Text>
            )}
            {data.status === "PENDING" && !mine && (
              <View style={styles.buttons}>
                <PairButton
                  label="수락"
                  dark
                  loading={accept.isPending}
                  disabled={busy}
                  onPress={() => {
                    reject.reset();
                    accept.mutate();
                  }}
                />
                <PairButton
                  label="거절"
                  loading={reject.isPending}
                  disabled={busy}
                  onPress={() => {
                    accept.reset();
                    reject.mutate();
                  }}
                />
              </View>
            )}
            {data.status === "ACCEPTED" && data.roomId && (
              <Button
                label="대화방으로 가기"
                onPress={() => router.replace(`/chats/${data.roomId!}`)}
              />
            )}
          </>
        )
      }
    >
      {request.isLoading && <ActivityIndicator />}
      {loadError && (
        <>
          <Text>{toApiError(loadError).message}</Text>
          {request.isError && (
            <Button label="다시 시도" onPress={() => request.refetch()} />
          )}
        </>
      )}
      {data && person && (
        <>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`${person.nickname} 프로필`}
            onPress={() => router.push(`/users/${person.userId}`)}
            style={styles.person}
          >
            <Avatar name={person.nickname} uri={person.profileImageUrl} />
            <Text style={styles.name}>{person.nickname}</Text>
            <Text style={styles.sub}>
              {timeAgo(data.createdAt)} {mine ? "보낸" : "받은"} 메시지
            </Text>
          </Pressable>
          <View style={styles.box}>
            <Text style={styles.content}>{data.content}</Text>
          </View>
          <Text style={[styles.sub, styles.center]}>
            {mine && data.status === "PENDING"
              ? "상대방의 수락을 기다리고 있어요."
              : STATUS[data.status]}
          </Text>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  buttons: { flexDirection: "row", gap: 10 },
  person: { alignItems: "center", gap: 10 },
  name: { fontSize: 18, fontWeight: "800", color: colors.text },
  sub: { fontSize: 12, color: colors.subText },
  center: { textAlign: "center" },
  box: {
    minHeight: 140,
    padding: 18,
    borderRadius: 18,
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  content: { fontSize: 14, lineHeight: 21, color: colors.text },
  error: { textAlign: "center", fontSize: 13, color: colors.danger },
});
