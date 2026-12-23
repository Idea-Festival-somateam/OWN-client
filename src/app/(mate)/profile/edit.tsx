import { useQuery, useQueryClient } from "@tanstack/react-query";
import { launchImageLibraryAsync } from "expo-image-picker";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";

import { toApiError } from "@/api/client";
import {
  getMyProfile,
  updateMyProfile,
  uploadProfileImage,
} from "@/api/profile";
import { useSportOptions } from "@/api/usePosts";
import { Button } from "@/components/Button";
import { Chip } from "@/components/Chip";
import { Avatar } from "@/components/ProfileView";
import { Screen } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import {
  DAYS,
  LEVELS,
  MAX_REGIONS,
  SPORT_LABELS,
  TIME_SLOTS,
} from "@/constants/options";
import { colors } from "@/constants/theme";
import { useRegions } from "@/hooks/useRegions";
import { useSession } from "@/stores/session";
import type { MyProfile, ProfileUpdate, Sport } from "@/types/user";
import { isNickname } from "@/utils/validation";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const toggle = <T,>(list: T[], value: T) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export default function EditProfileScreen() {
  const isLoggedIn = useSession((s) => s.isLoggedIn);
  const me = useQuery({
    queryKey: ["me"],
    queryFn: getMyProfile,
    enabled: isLoggedIn,
  });

  if (!isLoggedIn) return <Redirect href="/" />;
  if (!me.data) {
    return (
      <Screen back title="프로필 수정">
        {me.isError ? (
          <Text>{toApiError(me.error).message}</Text>
        ) : (
          <ActivityIndicator />
        )}
      </Screen>
    );
  }
  return <EditForm me={me.data} />;
}

function EditForm({ me }: { me: MyProfile }) {
  const queryClient = useQueryClient();
  const { options: sportOptions, isPending, isError } = useSportOptions();
  const [form, setForm] = useState<ProfileUpdate>({
    nickname: me.nickname,
    bio: me.bio,
    regions: me.regions,
    sports: me.sports,
    preferredDays: me.preferredDays,
    preferredTimes: me.preferredTimes,
    genderPublic: me.genderPublic,
    agePublic: me.agePublic,
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = (patch: Partial<ProfileUpdate>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  const toggleSport = (sport: Sport) =>
    set({
      sports: form.sports.some((s) => s.sport === sport)
        ? form.sports.filter((s) => s.sport !== sport)
        : [...form.sports, { sport, level: "ENTRY" }],
    });

  // 서버가 준 이름을 우선 쓰고, 없으면 앱에 있는 이름을 쓴다.
  const sportLabel = (sport: Sport) =>
    sportOptions.find((o) => o.code === sport)?.label ?? SPORT_LABELS[sport];

  const regionLimitText = `지역은 최대 ${MAX_REGIONS}개까지 고를 수 있어요.`;
  const toggleRegion = (code: string) => {
    if (!form.regions.includes(code) && form.regions.length >= MAX_REGIONS) {
      setError(regionLimitText);
      return;
    }
    setError("");
    set({ regions: toggle(form.regions, code) });
  };

  // 사진은 고르는 즉시 올린다.
  const pickImage = async () => {
    setError("");
    try {
      const result = await launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (result.canceled) return;
      const { uri, mimeType, fileSize } = result.assets[0];
      const type =
        mimeType ??
        (uri.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg");
      if (type !== "image/jpeg" && type !== "image/png") {
        setError("jpg, png 사진만 올릴 수 있어요.");
        return;
      }
      if (fileSize && fileSize > MAX_IMAGE_BYTES) {
        setError("5MB 이하의 사진만 올릴 수 있어요.");
        return;
      }
      setUploading(true);
      await uploadProfileImage({ uri, type });
      await queryClient.invalidateQueries({ queryKey: ["me"] });
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (saving) return;
    // 예전 한도(5개)로 저장한 지역이 남아 있으면 서버가 거절하니, 일부만 저장되기 전에 알린다.
    if (form.regions.length > MAX_REGIONS) {
      setError(regionLimitText);
      return;
    }
    setSaving(true);
    setError("");
    try {
      await updateMyProfile({ ...form, nickname: form.nickname.trim() });
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      if (router.canGoBack()) router.back();
      else router.replace("/profile");
    } catch (e) {
      setError(toApiError(e).message);
      setSaving(false);
    }
  };

  return (
    <Screen
      back
      title="프로필 수정"
      footer={
        <>
          {!!error && <Text style={styles.error}>{error}</Text>}
          <Button
            label="저장"
            onPress={save}
            loading={saving}
            disabled={!isNickname(form.nickname) || uploading}
          />
        </>
      }
    >
      <View style={styles.photo}>
        <Avatar name={me.nickname} uri={me.profileImageUrl} />
        <Button
          variant="text"
          label="사진 바꾸기"
          onPress={pickImage}
          loading={uploading}
        />
      </View>
      <TextField
        label="닉네임"
        maxLength={12}
        value={form.nickname}
        onChangeText={(nickname) => set({ nickname })}
        hint="2~12자"
      />
      <TextField
        label="자기소개"
        multiline
        maxLength={150}
        value={form.bio}
        onChangeText={(bio) => set({ bio })}
        hint={`${form.bio.length}/150`}
      />
      <Group title="관심 운동">
        {isPending && <ActivityIndicator />}
        {isError && <Text>운동 종목 조회에 실패했어요.</Text>}
        {sportOptions.map((s) => (
          <Chip
            key={s.code}
            label={s.label}
            selected={form.sports.some((x) => x.sport === s.code)}
            onPress={() => toggleSport(s.code)}
          />
        ))}
      </Group>
      {form.sports.map(({ sport, level }) => (
        <Group key={sport} title={`${sportLabel(sport)} 수준`}>
          {LEVELS.map((l) => (
            <Chip
              key={l.code}
              label={l.label}
              selected={level === l.code}
              onPress={() =>
                set({
                  sports: form.sports.map((s) =>
                    s.sport === sport ? { ...s, level: l.code } : s,
                  ),
                })
              }
            />
          ))}
        </Group>
      ))}
      <Group title="활동 지역">
        <RegionChips selected={form.regions} onToggle={toggleRegion} />
      </Group>
      <Group title="선호 요일">
        {DAYS.map((d) => (
          <Chip
            key={d.code}
            label={d.label}
            selected={form.preferredDays.includes(d.code)}
            onPress={() =>
              set({ preferredDays: toggle(form.preferredDays, d.code) })
            }
          />
        ))}
      </Group>
      <Group title="선호 시간대">
        {TIME_SLOTS.map((t) => (
          <Chip
            key={t.code}
            label={t.label}
            selected={form.preferredTimes.includes(t.code)}
            onPress={() =>
              set({ preferredTimes: toggle(form.preferredTimes, t.code) })
            }
          />
        ))}
      </Group>
      <View>
        <Toggle
          label="성별 공개"
          value={form.genderPublic}
          onChange={(genderPublic) => set({ genderPublic })}
        />
        <Toggle
          label="나이대 공개"
          value={form.agePublic}
          onChange={(agePublic) => set({ agePublic })}
        />
      </View>
    </Screen>
  );
}

function Group({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.group}>
      <Text style={styles.heading}>{title}</Text>
      <View style={styles.row}>{children}</View>
    </View>
  );
}

// 지역 목록은 서버(GET /v1/regions)가 주는 대로 보여 준다.
function RegionChips({
  selected,
  onToggle,
}: {
  selected: string[];
  onToggle: (code: string) => void;
}) {
  const { regions } = useRegions();
  return (
    <>
      {regions.map((r) => (
        <Chip
          key={r.code}
          label={r.label}
          selected={selected.includes(r.code)}
          onPress={() => onToggle(r.code)}
        />
      ))}
    </>
  );
}

function Toggle(props: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.toggle}>
      <Text style={styles.toggleLabel}>{props.label}</Text>
      <Switch
        accessibilityLabel={props.label}
        value={props.value}
        onValueChange={props.onChange}
        trackColor={{ false: "#D9DBE0", true: colors.text }}
        thumbColor="#FFFFFF"
        ios_backgroundColor="#D9DBE0"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { alignItems: "center" },
  group: { gap: 10 },
  heading: { fontSize: 15, fontWeight: "700", color: colors.text },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  toggle: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
  },
  toggleLabel: { fontSize: 15, color: colors.text },
  error: { color: colors.danger, fontSize: 13, textAlign: "center" },
});
