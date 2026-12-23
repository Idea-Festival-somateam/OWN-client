import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  cancelClubJoinRequest,
  getClub,
  getClubRoomId,
  joinClub,
  leaveClub,
} from "@/api/clubs";
import { toApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { clubTileColor, joinTypeLabel } from "@/components/ClubCard";
import { colors } from "@/constants/theme";
import { useRegions } from "@/hooks/useRegions";
import { useSession } from "@/stores/session";
import type { ClubDetail, ClubJoinResult } from "@/types/club";
import { sportLabel } from "@/utils/post";
import { canEditClub } from "@/utils/clubForm";

type Sheet = "more" | "leave" | "leader" | "cancel";

// 서버가 이 오류를 주면 그 사이에 상태가 바뀐 것이니 상세를 다시 받는다.
const STALE_CODES = new Set([
  "CLUB_FULL",
  "CLUB_KICKED",
  "CLUB_JOIN_REQUEST_NOT_FOUND",
  "NOT_CLUB_MEMBER",
]);

class BusyError extends Error {}

/** 클럽 상세와 가입 버튼 (피그마 클럽 07~17) */
export default function ClubDetailScreen() {
  const insets = useSafeAreaInsets();
  const { clubId } = useLocalSearchParams<{ clubId: string }>();
  const id = Number(clubId);
  const loggedIn = useSession((s) => s.isLoggedIn);
  const generation = useSession((s) => s.generation);
  const { labelOf } = useRegions();
  const cache = useQueryClient();

  // 닫히는 동안에도 내용이 남아 있게, 무엇을 보여줄지와 열렸는지를 따로 둔다.
  const [sheet, setSheet] = useState<Sheet>("more");
  const [sheetOpen, setSheetOpen] = useState(false);
  const openSheet = (next: Sheet) => {
    setSheet(next);
    setSheetOpen(true);
  };
  const closeSheet = () => setSheetOpen(false);
  // 안내 문구는 그 클럽에만 보인다. 주소의 clubId만 바뀌면 화면이 그대로 다시 쓰여서다.
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(
    null,
  );
  const message = notice?.id === id ? notice.text : null;
  const setMessage = (text: string | null) =>
    setNotice(text ? { id, text } : null);
  // 버튼을 연달아 눌러도 요청은 하나만 보낸다. isPending은 다음 렌더에야 바뀌니 ref로 막는다.
  const busy = useRef(false);

  const club = useQuery({
    queryKey: ["club", id, loggedIn, generation],
    queryFn: () => getClub(id),
    enabled: Number.isSafeInteger(id) && id > 0,
    retry: false,
  });
  const data = club.data;

  const refresh = () => {
    void cache.invalidateQueries({ queryKey: ["club", id] });
    void cache.invalidateQueries({ queryKey: ["clubs"] });
  };

  const guarded =
    <T,>(run: () => Promise<T>) =>
    async (): Promise<T> => {
      if (busy.current) throw new BusyError();
      busy.current = true;
      try {
        return await run();
      } finally {
        busy.current = false;
      }
    };

  const onFailed = (error: unknown) => {
    if (error instanceof BusyError) return;
    const apiError = toApiError(error);
    if (apiError.code === "CLUB_LEADER_CANNOT_LEAVE") {
      openSheet("leader");
      return;
    }
    closeSheet();
    setMessage(apiError.message);
    if (STALE_CODES.has(apiError.code)) refresh();
  };

  const join = useMutation({
    mutationFn: guarded<ClubJoinResult>(() => joinClub(id)),
    // 화면의 가입 방식이 아니라 서버가 준 result로 다음 상태를 정한다. 그 사이에 방식이 바뀔 수 있다.
    // 신청했으면 화면의 '가입 신청을 보냈어요' 안내가 대신 알려 준다.
    onSuccess: (result) => {
      setMessage(result.result === "JOINED" ? "클럽에 가입했어요." : null);
      refresh();
    },
    onError: onFailed,
  });

  const leave = useMutation({
    mutationFn: guarded(() => leaveClub(id)),
    onSuccess: () => {
      closeSheet();
      setMessage("클럽에서 나갔어요.");
      refresh();
    },
    onError: onFailed,
  });

  const cancel = useMutation({
    mutationFn: guarded(() => cancelClubJoinRequest(id)),
    onSuccess: () => {
      closeSheet();
      setMessage("가입 신청을 취소했어요.");
      refresh();
    },
    onError: onFailed,
  });

  // 방을 못 찾으면 채팅 목록으로 보낸다.
  const openChat = useMutation({
    mutationFn: guarded<number | null>(() =>
      getClubRoomId(id).catch(() => null),
    ),
    onSuccess: (roomId) => router.push(roomId ? `/chats/${roomId}` : "/chats"),
    onError: onFailed,
  });

  const member = !!data?.myRole && data.myRole !== "NONE";
  const pending = data?.myJoinRequest?.status === "PENDING";
  // 신청한 뒤 '바로 가입'으로 바뀐 클럽은 신청 중이어도 서버가 joinable을 준다. 가입을 누르면 바로 멤버가 된다.
  const canJoin = !!data?.joinable?.available;
  const kicked = data?.joinable?.reason === "CLUB_KICKED";
  const full = data?.joinable?.reason === "CLUB_FULL";

  const cancelButton = (
    <Pressable
      accessibilityRole="button"
      style={styles.secondary}
      onPress={() => openSheet("cancel")}
    >
      <Text style={styles.secondaryText}>신청 취소</Text>
    </Pressable>
  );

  const footer = data && (
    <View
      style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}
    >
      {message && <Text style={styles.message}>{message}</Text>}
      {!loggedIn ? (
        <Button
          label={joinLabel(data)}
          onPress={() =>
            router.push({
              pathname: "/login-required",
              params: { returnTo: `/clubs/${id}` },
            })
          }
        />
      ) : member ? (
        <Button
          label="클럽 채팅방 가기"
          loading={openChat.isPending}
          onPress={() => openChat.mutate()}
        />
      ) : pending && !canJoin ? (
        cancelButton
      ) : kicked ? (
        <Button label="가입할 수 없어요" disabled onPress={() => {}} />
      ) : full ? (
        <Button label="정원이 찼어요" disabled onPress={() => {}} />
      ) : (
        <>
          <Button
            label={joinLabel(data)}
            loading={join.isPending}
            onPress={() => {
              setMessage(null);
              join.mutate();
            }}
          />
          {pending && cancelButton}
        </>
      )}
    </View>
  );

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="뒤로"
          hitSlop={12}
          style={styles.headerSide}
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/clubs")
          }
        >
          <Text style={styles.back}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>클럽 정보</Text>
        <View style={[styles.headerSide, styles.headerRight]}>
          {member && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="더보기"
              hitSlop={12}
              onPress={() => openSheet("more")}
            >
              <Text style={styles.more}>•••</Text>
            </Pressable>
          )}
        </View>
      </View>

      {club.isPending && <ActivityIndicator style={styles.loading} />}
      {club.isError && (
        <View style={styles.error}>
          <Text style={styles.errorText}>{toApiError(club.error).message}</Text>
          <Button label="다시 시도" onPress={() => club.refetch()} />
        </View>
      )}

      {data && (
        <ScrollView contentContainerStyle={styles.content}>
          <View
            style={[
              styles.cover,
              { backgroundColor: clubTileColor(data.clubId) },
            ]}
          >
            {data.imageUrl ? (
              <Image
                source={{ uri: data.imageUrl }}
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
              />
            ) : (
              <Text style={styles.coverInitial}>
                {data.name.trim().charAt(0)}
              </Text>
            )}
          </View>

          <View style={styles.badges}>
            {member && <Badge label="가입한 클럽" dark />}
            {pending && <Badge label="신청 중" dark />}
            {full && <Badge label="정원 마감" />}
            <Badge label={sportLabel(data.sport, data.sportOther)} accent />
          </View>

          <Text style={styles.name}>{data.name}</Text>
          {data.description && (
            <Text style={styles.description}>{data.description}</Text>
          )}

          <Pressable
            accessibilityRole="button"
            style={styles.leader}
            onPress={() => router.push(`/users/${data.leader.userId}`)}
          >
            <View style={styles.avatar}>
              {data.leader.profileImageUrl ? (
                <Image
                  source={{ uri: data.leader.profileImageUrl }}
                  style={StyleSheet.absoluteFill}
                />
              ) : (
                <Text style={styles.avatarText}>
                  {data.leader.nickname.charAt(0)}
                </Text>
              )}
            </View>
            <View style={styles.flex}>
              <Text style={styles.leaderName}>{data.leader.nickname}</Text>
              <Text style={styles.leaderRole}>클럽장</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>

          <View style={styles.rows}>
            <InfoRow label="지역" value={labelOf(data.region)} />
            <InfoRow label="인원" value={membersText(data, member)} />
            <InfoRow label="가입 방식" value={joinTypeLabel(data)} />
          </View>

          {pending && data.myJoinRequest && (
            <Notice
              tone="accent"
              title="가입 신청을 보냈어요"
              body={
                canJoin
                  ? "이제 바로 가입할 수 있는 클럽이에요.\n가입하기를 누르면 바로 멤버가 돼요."
                  : `${formatDay(data.myJoinRequest.expiresAt)}까지 처리되지 않으면 만료돼요.\n결과는 알림으로 알려 드려요.`
              }
            />
          )}
          {kicked && (
            <Notice
              title="이 클럽에 가입할 수 없어요"
              body="클럽장이나 운영진이 강퇴 목록에서 풀어 주면 다시 가입할 수 있어요."
            />
          )}
        </ScrollView>
      )}

      {footer}

      {/* 시트는 Modal 하나에서 내용만 바꾼다. Modal을 따로 두면 iOS에서 앞의 것이 닫히는 동안 다음 것이 뜨지 않는다. */}
      <ActionSheet visible={sheetOpen} onClose={closeSheet}>
        {sheet === "more" && (
          <>
            <Text style={styles.sheetTitle}>더보기</Text>
            {data && canEditClub(data.myRole) && (
              <Pressable
                accessibilityRole="button"
                style={styles.menuRow}
                onPress={() => {
                  closeSheet();
                  router.push(`/clubs/${id}/edit`);
                }}
              >
                <Text style={styles.menuText}>클럽 정보 수정</Text>
                <Text style={styles.chevron}>›</Text>
              </Pressable>
            )}
            <Pressable
              accessibilityRole="button"
              style={styles.menuRow}
              onPress={() =>
                openSheet(data?.myRole === "LEADER" ? "leader" : "leave")
              }
            >
              <Text style={styles.menuText}>클럽 나가기</Text>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
            <SheetText label="닫기" onPress={closeSheet} />
          </>
        )}
        {sheet === "leave" && (
          <>
            <Text style={styles.sheetTitle}>{data?.name}에서 나갈까요?</Text>
            <Text style={styles.sheetBody}>
              클럽 채팅방에서도 나가고 이전 대화는 볼 수 없어요.{"\n"}나간
              뒤에도 다시 가입할 수 있어요.
            </Text>
            <Button
              label="클럽 나가기"
              loading={leave.isPending}
              onPress={() => leave.mutate()}
            />
            <SheetText label="취소" onPress={closeSheet} />
          </>
        )}
        {sheet === "leader" && (
          <>
            <Text style={styles.sheetTitle}>클럽장은 바로 나갈 수 없어요</Text>
            <Text style={styles.sheetBody}>
              다른 멤버에게 클럽장을 넘긴 뒤에 나가거나,{"\n"}클럽을 해체해
              주세요.
            </Text>
            <SheetText label="닫기" onPress={closeSheet} />
          </>
        )}
        {sheet === "cancel" && (
          <>
            <Text style={styles.sheetTitle}>가입 신청을 취소할까요?</Text>
            <Text style={styles.sheetBody}>
              취소한 뒤에도 다시 신청할 수 있어요.
            </Text>
            <Button
              label="신청 취소하기"
              loading={cancel.isPending}
              onPress={() => cancel.mutate()}
            />
            <SheetText label="계속 기다리기" onPress={closeSheet} />
          </>
        )}
      </ActionSheet>
    </View>
  );
}

const joinLabel = (club: Pick<ClubDetail, "joinType">) =>
  club.joinType === "INSTANT" ? "가입하기" : "가입 신청하기";

/** 멤버가 아니면 남은 자리도 알려 준다 */
function membersText(club: ClubDetail, member: boolean) {
  const base = `${club.memberCount} / ${club.capacity}명`;
  const left = club.capacity - club.memberCount;
  return member || left <= 0 ? base : `${base} · ${left}자리 남음`;
}

const formatDay = (iso: string) => {
  const date = new Date(iso);
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
};

function Badge({
  label,
  dark,
  accent,
}: {
  label: string;
  dark?: boolean;
  accent?: boolean;
}) {
  return (
    <View
      style={[
        styles.badge,
        dark && styles.badgeDark,
        accent && styles.badgeAccent,
      ]}
    >
      <Text
        style={[
          styles.badgeText,
          dark && styles.badgeDarkText,
          accent && styles.badgeAccentText,
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function Notice({
  title,
  body,
  tone,
}: {
  title: string;
  body: string;
  tone?: "accent";
}) {
  return (
    <View style={[styles.notice, tone === "accent" && styles.noticeAccent]}>
      <Text style={styles.noticeTitle}>{title}</Text>
      <Text style={styles.noticeBody}>{body}</Text>
    </View>
  );
}

function ActionSheet({
  visible,
  onClose,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityLabel="닫기"
          onPress={onClose}
        />
        <View
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}
        >
          {children}
        </View>
      </View>
    </Modal>
  );
}

function SheetText({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={8}
      style={styles.sheetText}
      onPress={onPress}
    >
      <Text style={styles.sheetTextLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  headerSide: { width: 40 },
  headerRight: { alignItems: "flex-end" },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
  },
  back: { fontSize: 34, lineHeight: 38, color: colors.text },
  more: { fontSize: 14, fontWeight: "800", color: colors.text },
  loading: { marginTop: 40 },
  error: { gap: 12, marginTop: 24, paddingHorizontal: 20 },
  errorText: { fontSize: 14, color: colors.text },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 },
  cover: {
    height: 180,
    borderRadius: 20,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  coverInitial: { fontSize: 48, fontWeight: "800", color: colors.text },
  badges: { flexDirection: "row", gap: 6, marginTop: 18 },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  badgeText: { fontSize: 11, fontWeight: "600", color: colors.subText },
  badgeDark: { backgroundColor: colors.text },
  badgeDarkText: { color: colors.white },
  badgeAccent: { backgroundColor: colors.accentSoft },
  badgeAccentText: { color: colors.accent },
  name: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.text,
    marginTop: 12,
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.subText,
    marginTop: 6,
  },
  leader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 16,
    marginTop: 18,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 15, fontWeight: "800", color: colors.text },
  leaderName: { fontSize: 15, fontWeight: "700", color: colors.text },
  leaderRole: { fontSize: 12, color: colors.subText, marginTop: 2 },
  chevron: { fontSize: 20, color: colors.subText },
  rows: { paddingVertical: 8 },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    gap: 16,
  },
  infoLabel: { fontSize: 13, color: colors.subText },
  infoValue: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  notice: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
    gap: 6,
  },
  noticeAccent: { backgroundColor: colors.accentSoft },
  noticeTitle: { fontSize: 14, fontWeight: "700", color: colors.text },
  noticeBody: { fontSize: 12, lineHeight: 18, color: colors.subText },
  footer: { paddingHorizontal: 20, paddingTop: 8, gap: 8 },
  message: { fontSize: 13, color: colors.subText, textAlign: "center" },
  secondary: {
    height: 54,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: { fontSize: 15, fontWeight: "700", color: colors.text },
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.35)",
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 28,
    gap: 12,
  },
  sheetTitle: { fontSize: 19, fontWeight: "800", color: colors.text },
  sheetBody: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.subText,
    marginBottom: 8,
  },
  menuRow: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  menuText: { fontSize: 15, color: colors.text },
  sheetText: { alignItems: "center", paddingVertical: 12 },
  sheetTextLabel: { fontSize: 14, color: colors.subText },
});
