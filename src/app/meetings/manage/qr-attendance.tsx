import { useQuery } from "@tanstack/react-query";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Location from "expo-location";
import { Redirect, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import QRCode from "react-native-qrcode-svg";

import {
  checkInAttendance,
  openAttendanceQr,
  reportHostAbsent,
} from "@/api/attendance";
import { toApiError } from "@/api/client";
import { getMyProfile } from "@/api/profile";
import { useClock } from "@/api/useClock";
import { Button } from "@/components/Button";
import { InfoBox } from "@/components/InfoBox";
import { ListStatus } from "@/components/ListStatus";
import { PersonRow } from "@/components/PersonRow";
import { Screen } from "@/components/Screen";
import { colors } from "@/constants/theme";
import { useAttendance, useAttendanceAction } from "@/hooks/useAttendance";
import { useSession } from "@/stores/session";
import type { PostAttendance } from "@/types/attendance";
import { askChoice, showAlert } from "@/utils/dialog";
import { formatDeadline } from "@/utils/post";

const QR_PREFIX = "own-attendance";

/** QR 출석. 방장은 모임 장소에서 QR을 만들고, 참가자는 그 QR을 찍는다 */
export default function QrAttendanceScreen() {
  const params = useLocalSearchParams<{ postId?: string }>();
  const postId = Number(params.postId);
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const me = useQuery({
    queryKey: ["me"],
    queryFn: getMyProfile,
    enabled: isLoggedIn,
  });
  // 누가 찍었는지, QR이 생겼는지 화면을 연 채로 보이게 다시 받는다
  const { attendance, post } = useAttendance(postId, 5000);

  if (!isLoggedIn) {
    return (
      <Redirect
        href={{
          pathname: "/login-required",
          params: {
            returnTo: `/meetings/manage/qr-attendance?postId=${postId}`,
          },
        }}
      />
    );
  }

  const data = attendance.data;
  const myId = me.data?.userId;
  if (!data || !post.data || myId === undefined) {
    return (
      <Screen back title="QR 출석">
        <ListStatus
          loading={attendance.isLoading || post.isLoading || me.isLoading}
          error={attendance.error ?? post.error ?? me.error}
          emptyText="모임을 찾을 수 없어요."
          onRetry={() => {
            attendance.refetch();
            post.refetch();
            me.refetch();
          }}
        />
      </Screen>
    );
  }

  // 서버가 아직 QR 출석을 배포하지 않았으면 qr 값이 없다
  if (!data.qr) {
    return (
      <Screen back title="QR 출석">
        <InfoBox
          title="아직 QR 출석을 쓸 수 없어요"
          body="서버 업데이트가 끝나면 쓸 수 있어요."
        />
      </Screen>
    );
  }

  const isHost = data.participants.some((p) => p.isAuthor && p.userId === myId);
  return (
    <Screen back title="QR 출석" description={post.data.title}>
      {isHost ? (
        <Host postId={postId} data={data} />
      ) : (
        <Member postId={postId} data={data} />
      )}
    </Screen>
  );
}

type Props = { postId: number; data: PostAttendance };

function Host({ postId, data }: Props) {
  const { qr, participants } = data;
  const [token, setToken] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);

  const open = async () => {
    setOpening(true);
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) {
        showAlert(
          "위치 권한이 필요해요",
          "모임 장소에 있는지 확인하려면 위치를 허용해 주세요.",
        );
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const result = await openAttendanceQr(postId, {
        latitude: coords.latitude,
        longitude: coords.longitude,
      });
      setToken(result.token);
    } catch (error) {
      showAlert("QR을 만들지 못했어요", toApiError(error).message);
    } finally {
      setOpening(false);
    }
  };

  const others = participants.filter((p) => !p.isAuthor);
  const present = others.filter((p) => p.status === "PRESENT").length;

  return (
    <>
      {qr.hostAbsent ? (
        <InfoBox
          title="방장이 오지 않은 것으로 처리됐어요"
          body="참가자 절반 이상이 알려서 노쇼로 기록됐어요."
        />
      ) : token ? (
        <View style={styles.qrBox}>
          <View style={styles.qr}>
            <QRCode value={`${QR_PREFIX}:${postId}:${token}`} size={240} />
          </View>
          <Text style={styles.hint}>참가자에게 이 QR을 보여 주세요.</Text>
        </View>
      ) : qr.canOpen ? (
        <>
          <InfoBox
            title={
              qr.hasLocation
                ? "모임 장소에서 300m 안에서 만들 수 있어요"
                : "QR을 만들어 참가자에게 보여 주세요"
            }
            body="시작 15분 뒤까지 QR이 없으면 참가자가 방장이 안 왔다고 알릴 수 있어요."
          />
          <Button label="QR 만들기" loading={opening} onPress={open} />
        </>
      ) : (
        <InfoBox
          title="지금은 QR을 만들 수 없어요"
          body={`${formatDeadline(qr.opensAt)}부터 모임이 끝날 때까지 만들 수 있어요.`}
        />
      )}
      <Text style={styles.count}>
        출석 {present}/{others.length}명
      </Text>
      <View>
        {others.map((p) => (
          <PersonRow key={p.userId} person={p}>
            <Text style={styles.badge}>
              {p.status === "PRESENT" ? "출석" : "아직"}
            </Text>
          </PersonRow>
        ))}
      </View>
    </>
  );
}

function Member({ postId, data }: Props) {
  const { qr } = data;
  const now = useClock();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  // 카메라는 같은 QR을 잇달아 여러 번 알려 준다
  const busy = useRef(false);
  const checkIn = useAttendanceAction(postId, (token: string) =>
    checkInAttendance(postId, token),
  );
  const report = useAttendanceAction(postId, () => reportHostAbsent(postId));

  const startScan = async () => {
    const result = permission?.granted ? permission : await requestPermission();
    if (result.granted) {
      busy.current = false;
      setScanning(true);
    } else if (!result.canAskAgain) {
      showAlert("카메라 권한이 필요해요", "설정에서 카메라를 허용해 주세요.");
      Linking.openSettings().catch(() => {});
    }
  };

  const onScan = ({ data: value }: { data: string }) => {
    if (busy.current) return;
    busy.current = true;
    setScanning(false);
    const [prefix, id, token] = value.split(":");
    if (prefix !== QR_PREFIX || Number(id) !== postId || !token) {
      showAlert("다른 QR이에요", "이 모임 방장의 출석 QR을 찍어 주세요.");
      return;
    }
    checkIn.mutate(token, {
      onError: (error) =>
        showAlert("출석하지 못했어요", toApiError(error).message),
    });
  };

  const askReport = async () => {
    const yes = await askChoice(
      "방장이 안 왔나요?",
      "참가자 절반 이상이 알리면 방장이 노쇼로 기록되고, 알린 사람은 출석이 돼요.",
      "안 왔어요",
      "취소",
    );
    if (yes)
      report.mutate(undefined, {
        onError: (error) =>
          showAlert("알리지 못했어요", toApiError(error).message),
      });
  };

  const progress = `${qr.reportCount}/${qr.reportsNeeded}명이 알렸어요.`;

  if (qr.hostAbsent) {
    return (
      <>
        <InfoBox
          title="방장이 오지 않은 것으로 처리됐어요"
          body={
            qr.myStatus === "PRESENT"
              ? "내 출석은 인정됐어요."
              : "아래 버튼으로 알리면 내 출석이 인정돼요."
          }
        />
        {qr.canReportHostAbsent && (
          <Button
            label="방장이 안 왔어요"
            loading={report.isPending}
            onPress={askReport}
          />
        )}
      </>
    );
  }
  if (qr.myStatus) {
    return (
      <InfoBox
        accent
        title={qr.myStatus === "PRESENT" ? "출석했어요" : "출석이 기록됐어요"}
        body="기록은 출석 기록에서 볼 수 있어요."
      />
    );
  }
  if (scanning) {
    return (
      <>
        <CameraView
          style={styles.camera}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
          onBarcodeScanned={onScan}
        />
        <Button
          label="닫기"
          variant="text"
          onPress={() => setScanning(false)}
        />
      </>
    );
  }
  if (qr.canCheckIn) {
    return (
      <>
        <InfoBox
          title="방장의 QR을 찍어 주세요"
          body="찍지 않으면 모임이 끝날 때 노쇼로 기록돼요."
        />
        <Button
          label="QR 찍기"
          loading={checkIn.isPending}
          onPress={startScan}
        />
      </>
    );
  }
  if (qr.canReportHostAbsent) {
    return (
      <>
        <InfoBox title="아직 방장의 QR이 없어요" body={progress} />
        <Button
          label="방장이 안 왔어요"
          loading={report.isPending}
          onPress={askReport}
        />
      </>
    );
  }
  if (!qr.opened && now >= Date.parse(data.recordDeadlineAt)) {
    return (
      <InfoBox
        title="QR 출석 기간이 지났어요"
        body="방장이 QR을 만들지 않아 출석 기록이 없어요."
      />
    );
  }
  if (qr.reported) {
    return <InfoBox title="방장이 안 왔다고 알렸어요" body={progress} />;
  }
  return (
    <InfoBox
      title={
        qr.opened ? "QR 출석이 끝났어요" : "방장이 QR을 만들면 찍을 수 있어요"
      }
      body={
        qr.opened
          ? "모임이 끝난 뒤에는 찍을 수 없어요."
          : `${formatDeadline(qr.reportableAt)}까지 QR이 없으면 방장이 안 왔다고 알릴 수 있어요.`
      }
    />
  );
}

const styles = StyleSheet.create({
  qrBox: { alignItems: "center", gap: 14, paddingVertical: 8 },
  // 어두운 화면에서도 읽히게 흰 여백을 둔다
  qr: { padding: 16, borderRadius: 16, backgroundColor: colors.white },
  hint: { fontSize: 13, color: colors.subText },
  camera: { width: "100%", aspectRatio: 1, borderRadius: 16 },
  count: { fontSize: 14, fontWeight: "700", color: colors.text },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    overflow: "hidden",
    fontSize: 11,
    color: colors.subText,
    backgroundColor: colors.surface,
  },
});
