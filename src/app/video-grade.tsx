import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import {
  useQuery,
  useQueryClient,
  useMutation,
  type QueryClient,
} from "@tanstack/react-query";
import { useSession } from "@/stores/session";
import { Button } from "@/components/Button";
import { isNetworkError, toApiError } from "@/api/client";
import {
  deleteGrade,
  failures,
  getAnalysis,
  getCatalog,
  getGrades,
  type Grades,
  type Result,
} from "@/api/videoGrades";
import {
  Disclaimer,
  sportName,
  levelName,
} from "@/components/video/ProfileGrades";
import { Capture } from "@/components/video/Capture";
import { s, Option, Sheet } from "@/components/video/ui";
import type { Sport } from "@/types/user";

function refresh(client: QueryClient) {
  for (const key of ["video-grades", "me", "user"])
    void client.invalidateQueries({ queryKey: [key] });
}
function home() {
  router.replace("/video-grade");
}
function back() {
  if (router.canGoBack()) router.back();
  else router.replace("/profile");
}
function show(id: number) {
  router.push({ pathname: "/video-grade", params: { analysisId: String(id) } });
}
function retry(sport: Sport, motion: string) {
  router.replace({
    pathname: "/video-grade",
    params: { sport, motion, step: "guide" },
  });
}

export default function VideoGradeScreen() {
  const { analysisId, sport, motion, step } = useLocalSearchParams<{
    analysisId?: string;
    sport?: Sport;
    motion?: string;
    step?: string;
  }>();
  const generation = useSession((s) => s.generation);
  return (
    <SafeAreaView style={s.fill}>
      <ScrollView contentContainerStyle={s.page}>
        <Pressable accessibilityLabel="뒤로 가기" onPress={back} style={s.back}>
          <Text style={s.title}>‹</Text>
        </Pressable>
        {analysisId ? (
          <AnalysisView id={Number(analysisId)} generation={generation} />
        ) : (
          <Library
            generation={generation}
            sport={sport}
            motion={motion}
            step={step}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function ErrorView({ error, reload }: { error: unknown; reload: () => void }) {
  return (
    <>
      <Text style={s.error}>{toApiError(error).message}</Text>
      <Button label="다시 시도" onPress={reload} />
    </>
  );
}

function Library({
  generation,
  sport,
  motion,
  step,
}: {
  generation: number;
  sport?: Sport;
  motion?: string;
  step?: string;
}) {
  const client = useQueryClient();
  const grades = useQuery({
    queryKey: ["video-grades", generation],
    queryFn: getGrades,
    retry: false,
  });
  const catalog = useQuery({
    queryKey: ["video-motions"],
    queryFn: getCatalog,
    retry: false,
    enabled: !!step || grades.data?.sports.length === 0,
  });
  const [selected, setSelected] = useState(sport);
  const [code, setCode] = useState(motion);
  const [expanded, setExpanded] = useState(false);
  if (grades.error && !(grades.data && isNetworkError(grades.error)))
    return <ErrorView error={grades.error} reload={() => grades.refetch()} />;
  if (!grades.data) return <ActivityIndicator />;
  if (!step && grades.data.sports.length)
    return <History grades={grades.data} />;
  if (catalog.error && !(catalog.data && isNetworkError(catalog.error)))
    return <ErrorView error={catalog.error} reload={() => catalog.refetch()} />;
  if (!catalog.data) return <ActivityIndicator />;
  const sports = catalog.data.sports.filter((item) => item.motions.length);
  const group = sports.find((g) => g.sport === selected) ?? sports[0];
  if (!group) return <Text>현재 분석할 수 있는 동작이 없어요.</Text>;
  const choice = group.motions.find((m) => m.code === code);
  if (step === "guide" && choice)
    return (
      <Capture
        catalog={catalog.data}
        sport={group.sport}
        motion={choice}
        consented={grades.data.consented}
        submitted={(id) => {
          client.setQueryData<Grades>(
            ["video-grades", generation],
            (current) => (current ? { ...current, consented: true } : current),
          );
          router.replace({
            pathname: "/video-grade",
            params: { analysisId: String(id) },
          });
        }}
      />
    );
  const current = choice ?? group.motions[0];
  return (
    <>
      <Text style={s.title}>AI 영상 등급</Text>
      <Text style={s.note}>영상으로 운동 동작을 확인해 보세요.</Text>
      <Text style={s.note}>운동 종목</Text>
      <Pressable onPress={() => setExpanded(!expanded)} style={[s.row, s.card]}>
        <Text style={[s.fill, s.bold]}>{sportName(group.sport)}</Text>
        <Text style={s.note}>다른 종목 ›</Text>
      </Pressable>
      {expanded && (
        <View style={s.wrap}>
          {sports.map((g) => (
            <Pressable
              key={g.sport}
              style={[s.pill, g === group && s.dark]}
              onPress={() => {
                setSelected(g.sport);
                setCode(undefined);
                setExpanded(false);
              }}
            >
              <Text style={g === group ? s.white : undefined}>
                {sportName(g.sport)}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <Text style={s.note}>찍을 동작</Text>
      <View style={s.group}>
        {group.motions.map((m) => (
          <Option
            label={m.name}
            detail={m.angle + "에서 찍어요"}
            selected={current === m}
            key={m.code}
            onPress={() => setCode(m.code)}
          />
        ))}
      </View>
      <Disclaimer />
      <View style={s.footer}>
        <Button
          label="다음 · 찍는 방법"
          onPress={() =>
            router.push({
              pathname: "/video-grade",
              params: {
                sport: group.sport,
                motion: current.code,
                step: "guide",
              },
            })
          }
        />
      </View>
    </>
  );
}

function History({ grades }: { grades: Grades }) {
  const [selection, setSelection] = useState<Sport>();
  const group =
    grades.sports.find((g) => g.sport === selection) ?? grades.sports[0];
  return (
    <>
      <Text style={s.title}>내 AI 영상 등급</Text>
      <Text style={s.note}>종목별로 최근에 분석한 동작을 확인하세요.</Text>
      <View style={s.wrap}>
        {grades.sports.map((g) => (
          <Pressable
            key={g.sport}
            style={[s.pill, g === group && s.dark]}
            onPress={() => setSelection(g.sport)}
          >
            <Text style={g === group ? s.white : undefined}>
              {sportName(g.sport)}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={[s.card, s.peach]}>
        <Text style={s.note}>
          {sportName(group.sport)} · 동작 {group.motions.length}개 평균
        </Text>
        <Text style={s.heading}>
          {levelName(group.level)}　{group.average.toFixed(2)} / 4점
        </Text>
      </View>
      <Disclaimer />
      {group.motions.map((m) => (
        <Pressable
          key={m.motion}
          style={[s.row, s.card]}
          onPress={() => show(m.analysisId)}
        >
          <Text style={[s.bold, s.fill]}>{m.motionName}</Text>
          <Text>
            {levelName(m.result.level)} · {m.result.average.toFixed(2)}점　›
          </Text>
        </Pressable>
      ))}
      <View style={s.footer}>
        <Button
          label="새 영상 찍기"
          onPress={() =>
            router.push({
              pathname: "/video-grade",
              params: { step: "select", sport: group.sport },
            })
          }
        />
      </View>
    </>
  );
}

function AnalysisView({ id, generation }: { id: number; generation: number }) {
  const client = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const query = useQuery({
    queryKey: ["video-analysis", generation, id],
    queryFn: () => getAnalysis(id),
    retry: false,
    refetchInterval: (q) =>
      q.state.data?.status === "ANALYZING" &&
      (!q.state.error || isNetworkError(q.state.error))
        ? 3000
        : false,
  });
  const item = query.data;
  useEffect(() => {
    if (item?.status === "DONE") refresh(client);
  }, [item?.status, client]);
  const remove = useMutation({
    mutationFn: deleteGrade,
    onSuccess: () => {
      refresh(client);
      client.removeQueries({
        queryKey: ["video-analysis", generation],
        type: "inactive",
      });
      home();
    },
  });
  if (query.error && !(item && isNetworkError(query.error)))
    return <ErrorView error={query.error} reload={() => query.refetch()} />;
  if (!item) return <ActivityIndicator />;
  const result = item.result;
  const pending = item.status === "ANALYZING";
  return (
    <>
      <Text style={s.title}>{pending ? "분석 중" : "분석 결과"}</Text>
      <Text style={s.note}>
        {sportName(item.sport)} · {item.motionName}
        {item.finishedAt
          ? " · " + new Date(item.finishedAt).toLocaleDateString("ko-KR")
          : ""}
      </Text>
      {pending ? (
        <>
          <View style={s.center}>
            <ActivityIndicator size="large" />
            <Text style={s.heading}>AI가 동작을 살펴보고 있어요</Text>
            <Text style={s.note}>화면을 나가도 분석은 계속돼요.</Text>
          </View>
          <Button variant="text" label="나가기" onPress={back} />
        </>
      ) : !result || item.status === "FAILED" ? (
        <>
          <View style={s.center}>
            <Text style={s.heading}>영상을 분석하지 못했어요</Text>
            <Text style={s.note}>
              {failures[item.failureReason ?? "AI_ERROR"] ?? failures.AI_ERROR}
            </Text>
          </View>
          <Button
            label="찍는 방법 보고 다시 찍기"
            onPress={() => retry(item.sport, item.motion)}
          />
        </>
      ) : (
        <>
          <Details result={result} />
          <View style={s.footer}>
            {remove.error && (
              <Text style={s.error}>{toApiError(remove.error).message}</Text>
            )}
            <Button
              label="결과 지우기"
              variant="text"
              loading={remove.isPending}
              onPress={() => setConfirm(true)}
            />
            <View style={s.row}>
              <View style={s.fill}>
                <Button
                  variant="text"
                  label="다시 찍기"
                  onPress={() => retry(item.sport, item.motion)}
                />
              </View>
              <View style={s.fill}>
                <Button label="확인" onPress={home} />
              </View>
            </View>
          </View>
          {confirm && (
            <Sheet
              title={item.motionName + " 결과를 지울까요?"}
              action="결과 지우기"
              cancel={() => setConfirm(false)}
              confirm={() => {
                setConfirm(false);
                remove.mutate(item.motion);
              }}
            >
              <Text style={s.note}>
                이 동작의 이전 결과까지 모두 지워져요. 되돌릴 수 없어요. 종목
                등급은 남은 동작으로 다시 계산해요.
              </Text>
            </Sheet>
          )}
        </>
      )}
    </>
  );
}

const labels = {
  ready: "준비",
  motion: "동작",
  balance: "균형",
  finish: "마무리",
};
function Details({ result }: { result: Result }) {
  return (
    <>
      <View style={[s.card, s.peach, s.row]}>
        <View style={s.fill}>
          <Text style={s.note}>AI 영상 등급</Text>
          <Text style={s.title}>{levelName(result.level)}</Text>
        </View>
        <View>
          <Text style={s.bold}>{result.average.toFixed(2)} / 4점</Text>
          <Text style={s.note}>
            확신도　
            {{ LOW: "낮음", MEDIUM: "보통", HIGH: "높음" }[result.confidence]}
          </Text>
        </View>
      </View>
      <Disclaimer />
      {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
        <View style={s.row} key={key}>
          <Text style={{ width: 46 }}>{labels[key]}</Text>
          {[1, 2, 3, 4].map((n) => (
            <View key={n} style={[s.bar, n <= result.scores[key] && s.dark]} />
          ))}
          <Text>{result.scores[key]} / 4</Text>
        </View>
      ))}
      <View style={s.card}>
        <Text style={s.bold}>잘하는 점</Text>
        <Text style={s.note}>
          {result.strengths.join("\n") || "추가 의견이 없어요."}
        </Text>
      </View>
      <View style={s.card}>
        <Text style={s.bold}>고칠 점</Text>
        <Text style={s.note}>
          {result.improvements.join("\n") || "추가 의견이 없어요."}
        </Text>
      </View>
    </>
  );
}
