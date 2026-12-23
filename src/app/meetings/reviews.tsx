import { useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getMeetingDetail } from "@/api/meetings";
import { getMyProfile } from "@/api/profile";
import { getReviews, getResults } from "@/api/reviews";
import { isNetworkError, toApiError } from "@/api/client";
import {
  ReviewList,
  ReviewEditor,
  Vote,
  ResultList,
  styles as s,
  openView,
  back,
  useDeadline,
} from "@/components/MatchReviews";
import { Button } from "@/components/Button";

export default function MatchReviews() {
  const {
    postId,
    view = "list",
    userId,
  } = useLocalSearchParams<{
    postId: string;
    view?: string;
    userId?: string;
  }>();
  const id = Number(postId);
  const valid = Number.isSafeInteger(id) && id > 0;
  const results = view === "results";
  const me = useQuery({
    queryKey: ["me"],
    queryFn: getMyProfile,
    enabled: valid,
  });
  const title = useQuery({
    queryKey: ["reviewTitle", id],
    queryFn: () => getMeetingDetail(id),
    enabled: valid,
    retry: false,
  });
  const query = useQuery({
    queryKey: [results ? "results" : "reviews", id, me.data?.userId],
    queryFn: async () =>
      results ? await getResults(id) : await getReviews(id),
    enabled: valid && !!me.data,
    retry: false,
    gcTime: 0,
    staleTime: 0,
  });
  const data = query.data;
  const reviews = data && "targets" in data ? data : null;
  const deadline = useDeadline(reviews?.deadlineAt);
  const editable = !!reviews?.open && deadline.active;
  // 재조회 중 연결이 끊겨도 편집기를 유지하되 서버의 접근 거절은 표시한다.
  const hasData = !!data && !!me.data;
  const error = [me.error, query.error].find(
    (err) => err && !(hasData && isNetworkError(err)),
  );
  const targets =
    reviews?.targets.filter((t) => t.userId !== me.data?.userId) ?? [];
  const target = targets.find((t) => t.userId === Number(userId));
  function content() {
    if (!valid) return <Text>경기 정보를 확인할 수 없어요.</Text>;
    if (error)
      return (
        <View style={s.group}>
          <Text>{toApiError(error).message}</Text>
          {toApiError(error).code === "NOT_ATTENDED" ? (
            <Button
              label="경기 결과 보기"
              onPress={() => openView(id, "results")}
            />
          ) : (
            <Button
              label="다시 시도"
              onPress={() =>
                error === me.error ? me.refetch() : query.refetch()
              }
            />
          )}
        </View>
      );
    if (!data || !me.data) return <ActivityIndicator />;
    if ("participants" in data)
      return <ResultList results={data} me={me.data.userId} id={id} />;
    if (view === "vote")
      return (
        <Vote
          id={id}
          targets={targets}
          selected={data.mvpVoteUserId}
          editable={editable}
          deadline={deadline.label}
        />
      );
    if (view === "edit")
      return target ? (
        <ReviewEditor
          key={target.userId}
          target={target}
          id={id}
          clubId={title.data && (title.data.club?.clubId ?? null)}
          sport={data.sportOther || data.sport}
          editable={editable}
          deadline={deadline.label}
        />
      ) : (
        <Text>평가할 수 없는 참가자예요.</Text>
      );
    return (
      <ReviewList
        id={id}
        targets={targets}
        selected={data.mvpVoteUserId}
        editable={editable}
        deadline={deadline.label}
      />
    );
  }
  return (
    <SafeAreaView style={s.fill}>
      <KeyboardAvoidingView
        style={s.fill}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.page}
        >
          <View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="뒤로 가기"
              style={s.back}
              onPress={back}
            >
              <Text style={s.arrow}>‹</Text>
            </Pressable>
            <Text style={s.title}>
              {results
                ? "경기 결과"
                : view === "vote"
                  ? "MVP 투표"
                  : "경기 평가"}
            </Text>
            <Text style={s.subtitle}>
              {view === "vote"
                ? "가장 잘한 사람 1명에게 투표해요."
                : title.data?.title || "경기 기록"}
            </Text>
          </View>
          {content()}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
