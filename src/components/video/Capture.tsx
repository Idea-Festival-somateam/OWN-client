import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, Text, View } from "react-native";
import * as Picker from "expo-image-picker";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEvent } from "expo";
import { Button } from "@/components/Button";
import { ApiError, toApiError } from "@/api/client";
import type { Catalog, Motion } from "@/api/videoGrades";
import type { Sport } from "@/types/user";
import { s, Sheet } from "./ui";
import { sportName } from "./ProfileGrades";
import { uploadFrames } from "./frames";
import { analysisDuration } from "@/utils/videoFrames";

type Props = {
  catalog: Catalog;
  sport: Sport;
  motion: Motion;
  consented: boolean;
  submitted: (id: number) => void;
};
export function Capture(props: Props) {
  const { sport, motion, catalog } = props;
  const [clip, setClip] = useState<{ uri: string; camera: boolean } | null>(
    null,
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const max = Math.min(catalog.maxDurationSeconds, 15);
  async function choose(camera: boolean) {
    setBusy(true);
    setError("");
    try {
      if (camera && !(await Picker.requestCameraPermissionsAsync()).granted) {
        setError("설정에서 카메라 접근을 허용해 주세요.");
        return;
      }
      const options: Picker.ImagePickerOptions = {
        mediaTypes: ["videos"],
        videoMaxDuration: max,
        allowsEditing: false,
      };
      const picked = camera
        ? await Picker.launchCameraAsync(options)
        : await Picker.launchImageLibraryAsync(options);
      if (picked.canceled) return;
      const video = picked.assets[0];
      if (
        video.duration != null &&
        video.duration > 0 &&
        !analysisDuration(video.duration / 1000, catalog, camera)
      ) {
        setError(max + "초 이하 영상만 분석할 수 있어요.");
        return;
      }
      if (!/^(file|content):\/\//.test(video.uri)) {
        setError("기기에 저장된 영상을 골라 주세요.");
        return;
      }
      setClip({ uri: video.uri, camera });
    } catch {
      setError("영상을 열 수 없어요. 카메라와 사진 접근 권한을 확인해 주세요.");
    } finally {
      setBusy(false);
    }
  }
  if (clip) return <Preview {...props} {...clip} again={() => setClip(null)} />;
  const tips = [
    [
      motion.angle + "에서 찍어 주세요",
      "휴대폰을 고정하거나 다른 사람에게 부탁해 주세요. 자전거·등산·클라이밍 중 직접 촬영하지 마세요.",
    ],
    ["머리부터 발끝까지 보여 주세요", "공과 운동 도구도 화면에 들어와야 해요."],
    ["같은 동작을 2~3번 반복해 주세요", max + "초까지 분석할 수 있어요."],
    [
      "혼자 나오게 찍어 주세요",
      "다른 사람이 나오면 누구를 분석할지 알 수 없어요.",
    ],
    [
      "밝고 촬영이 허용된 곳에서 찍어 주세요",
      "수영장에서는 먼저 시설에 촬영 가능 여부를 확인해 주세요.",
    ],
  ];
  return (
    <>
      <Text style={s.title}>찍는 방법</Text>
      <Text style={s.note}>
        {sportName(sport)} · {motion.name}
      </Text>
      {tips.map(([label, detail], i) => (
        <View key={label} style={s.row}>
          <Text style={[s.pill, s.peach]}>{i + 1}</Text>
          <View style={s.fill}>
            <Text style={s.bold}>{label}</Text>
            <Text style={s.note}>{detail}</Text>
          </View>
        </View>
      ))}
      <View style={s.card}>
        <Text style={s.bold}>AI가 보는 점</Text>
        <Text style={s.note}>준비 · 동작 · 균형 · 마무리</Text>
      </View>
      {!!error && <Text style={s.error}>{error}</Text>}
      {Platform.OS === "web" ? (
        <Text style={s.note}>
          촬영과 분석은 Android 또는 iOS 앱에서 이용해 주세요.
        </Text>
      ) : (
        <View style={[s.footer, s.row]}>
          <View style={s.fill}>
            <Button
              disabled={busy}
              variant="text"
              label="앨범에서 고르기"
              onPress={() => choose(false)}
            />
          </View>
          <View style={s.fill}>
            <Button
              disabled={busy}
              label="영상 찍기"
              onPress={() => choose(true)}
            />
          </View>
        </View>
      )}
    </>
  );
}
function Preview({
  uri,
  camera,
  catalog,
  motion,
  sport,
  consented,
  submitted,
  again,
}: Props & { uri: string; camera: boolean; again: () => void }) {
  const player = useVideoPlayer(uri);
  const { status } = useEvent(player, "statusChange", {
    status: player.status,
  });
  const source = useEvent(player, "sourceLoad");
  const duration = source?.duration || player.duration;
  const usable = analysisDuration(duration, catalog, camera);
  const [asking, setAsking] = useState(false);
  const [requiresConsent, setRequiresConsent] = useState(!consented);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const limit = Math.min(15, catalog.maxDurationSeconds);
  async function submit(consent: boolean) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setAsking(false);
    setError("");
    try {
      player.pause();
      const { analysisId } = await uploadFrames(
        player,
        catalog,
        sport,
        motion.code,
        consent,
        controller.signal,
        camera,
      );
      if (!controller.signal.aborted) submitted(analysisId);
    } catch (e) {
      if (controller.signal.aborted) return;
      const problem = toApiError(e);
      if (problem.code === "VIDEO_CONSENT_REQUIRED") {
        setRequiresConsent(true);
        setAsking(true);
      } else
        setError(
          e instanceof ApiError || problem.code !== "SERVER"
            ? problem.message
            : "사진 추출 또는 전송에 실패했어요. 다시 시도해 주세요.",
        );
    } finally {
      request.current = null;
      setBusy(false);
    }
  }
  return (
    <>
      <Text style={s.title}>영상 확인</Text>
      <Text style={s.note}>
        {sportName(sport)} · {motion.name}{" "}
        {duration > 0 ? "· " + duration.toFixed(1) + "초" : ""}
      </Text>
      <VideoView
        player={player}
        nativeControls={!busy}
        contentFit="contain"
        style={{
          width: "100%",
          height: 320,
          borderRadius: 18,
          backgroundColor: "#1F2225",
        }}
      />
      <View style={s.card}>
        <Text style={s.bold}>영상 원본은 기기에 남아요</Text>
        <Text style={s.note}>
          기기에서 뽑은 사진만 전송해요. 다른 사람이 보이면 다시 찍어 주세요.
        </Text>
      </View>
      {status === "error" ? (
        <Text style={s.error}>
          영상을 읽을 수 없어요. 다른 영상을 골라 주세요.
        </Text>
      ) : duration > limit && !usable ? (
        <Text style={s.error}>{limit}초 이하 영상을 골라 주세요.</Text>
      ) : null}
      {!!error && <Text style={s.error}>{error}</Text>}
      {busy ? (
        <View style={s.center}>
          <ActivityIndicator />
          <Text>사진을 추출해 보내고 있어요</Text>
        </View>
      ) : (
        <View style={[s.footer, s.row]}>
          <View style={s.fill}>
            <Button label="다시 찍기" variant="text" onPress={again} />
          </View>
          <View style={s.fill}>
            <Button
              label="분석하기"
              disabled={status !== "readyToPlay" || !usable}
              onPress={() =>
                requiresConsent ? setAsking(true) : submit(false)
              }
            />
          </View>
        </View>
      )}
      {asking && (
        <Sheet
          title="영상 분석에 동의할까요?"
          action="동의하고 분석하기"
          confirm={() => submit(true)}
          cancel={() => setAsking(false)}
        >
          <Text style={s.note}>
            얼굴이 보일 수 있는 사진과 종목, 동작을 OWN 서버와 AI
            제공사(Anthropic)에 보내요. 영상 파일, 소리, 닉네임, 프로필은 AI에
            보내지 않아요.
          </Text>
          <Text style={s.note}>
            OWN은 분석이 끝나면 사진을 지워요. AI 제공사는 일반적으로 30일
            이내에 삭제하지만 정책 위반으로 표시된 내용은 최대 2년, 분류 점수는
            최대 7년 보관할 수 있어요. 법에 따라 더 보관할 수도 있어요.
          </Text>
          <Text style={s.note}>
            등급은 프로필에 공개되고 상세 평가는 나만 볼 수 있어요. 결과는
            언제든 지울 수 있어요.
          </Text>
        </Sheet>
      )}
    </>
  );
}
