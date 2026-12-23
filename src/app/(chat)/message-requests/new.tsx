import { useMutation, useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { ApiError, toApiError } from "@/api/client";
import { sendMessageRequest } from "@/api/messageRequests";
import { getUser } from "@/api/profile";
import { Button } from "@/components/Button";
import { Avatar } from "@/components/ProfileView";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useSession } from "@/stores/session";

const MAX = 1000;

/** 메시지 요청 쓰기와 보낸 뒤 안내 (피그마 97, 98) */
export default function NewMessageRequestScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const id = Number(userId);
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const user = useQuery({
    queryKey: ["user", id],
    queryFn: () => getUser(id),
    enabled: isLoggedIn && Number.isInteger(id),
  });
  const [text, setText] = useState("");
  const content = text.trim();
  const send = useMutation({
    mutationFn: () => sendMessageRequest(id, content),
    onError: (e) => {
      // 그 사이에 1:1 방이 열렸으면 요청 대신 그 방으로 간다.
      const { code, details } = toApiError(e);
      const roomId = Number(details?.roomId);
      if (code === "DIRECT_ROOM_EXISTS" && roomId)
        router.replace(`/chats/${roomId}`);
    },
  });

  if (!isLoggedIn) {
    return (
      <Redirect
        href={{
          pathname: "/login-required",
          params: { returnTo: `/users/${id}` },
        }}
      />
    );
  }

  const nickname = user.data?.nickname ?? "";

  if (send.isSuccess) {
    return (
      <Screen
        back
        title="메시지 요청"
        footer={
          <Button
            label="프로필로 돌아가기"
            onPress={() => router.dismissTo(`/users/${id}`)}
          />
        }
      >
        <View style={styles.done}>
          <Image
            source={require("../../../../assets/images/meeting-character.png")}
            style={styles.mate}
            contentFit="contain"
          />
          <Text style={styles.doneTitle}>메시지 요청을 보냈어요!</Text>
          <Text style={styles.center}>
            {nickname} 님이 요청을 수락하면{"\n"}바로 대화를 시작할 수 있어요.
          </Text>
        </View>
        <View style={styles.waiting}>
          <View style={styles.dot} />
          <Text style={styles.waitingText}>수락 대기 중</Text>
        </View>
      </Screen>
    );
  }

  const loadError = Number.isInteger(id)
    ? user.error
    : new ApiError("USER_NOT_FOUND", "찾을 수 없는 사용자예요.");

  return (
    <Screen
      back
      title="메시지 요청"
      footer={
        user.data && (
          <>
            {send.isError && (
              <Text style={styles.error}>{toApiError(send.error).message}</Text>
            )}
            <Button
              label="요청 보내기"
              disabled={!content}
              loading={send.isPending}
              onPress={() => send.mutate()}
            />
          </>
        )
      }
    >
      {user.isLoading && <ActivityIndicator />}
      {loadError && <Text>{toApiError(loadError).message}</Text>}
      {user.data && (
        <>
          <View style={styles.person}>
            <Avatar name={nickname} uri={user.data.profileImageUrl} />
            <Text style={styles.name}>{nickname} 님께</Text>
            <Text style={styles.center}>
              상대방이 수락하면 대화를 시작할 수 있어요.
            </Text>
          </View>
          <View style={styles.section}>
            <Text style={styles.heading}>첫 메시지</Text>
            <TextInput
              accessibilityLabel="첫 메시지"
              placeholder="어떤 이야기를 나누고 싶은지 적어 주세요"
              placeholderTextColor={colors.placeholder}
              value={text}
              onChangeText={setText}
              maxLength={MAX}
              multiline
              {...(Platform.OS === "web" && { rows: 5 })}
              style={styles.input}
            />
            <Text style={styles.count}>
              {text.length}/{MAX}
            </Text>
            <Text style={styles.hint}>
              상대방이 수락하기 전에는 추가로 메시지를 보낼 수 없어요.
            </Text>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  person: { alignItems: "center", gap: 12 },
  name: { fontSize: 18, fontWeight: "800", color: colors.text },
  center: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.subText,
    textAlign: "center",
  },
  section: { gap: 10 },
  heading: { fontSize: 15, fontWeight: "700", color: colors.text },
  input: {
    minHeight: 146,
    padding: 16,
    borderRadius: 18,
    backgroundColor: colors.surface,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
    textAlignVertical: "top",
  },
  count: { alignSelf: "flex-end", fontSize: 11, color: colors.subText },
  hint: { fontSize: 12, color: colors.subText },
  error: { textAlign: "center", fontSize: 13, color: colors.danger },
  done: { alignItems: "center", gap: 14, paddingTop: 40 },
  mate: { width: 160, height: 160 },
  doneTitle: { fontSize: 20, fontWeight: "800", color: colors.text },
  waiting: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 18,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  dot: { width: 11, height: 11, borderRadius: 6, backgroundColor: colors.text },
  waitingText: { fontSize: 14, fontWeight: "600", color: colors.text },
});
