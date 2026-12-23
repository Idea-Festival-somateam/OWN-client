import { useQueryClient } from "@tanstack/react-query";
import { router, usePreventRemove } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { toApiError } from "@/api/client";
import { createClub, updateClub, uploadClubImage } from "@/api/clubs";
import { useSports } from "@/api/usePosts";
import { ClubThumbnail } from "@/components/ClubCard";
import { colors } from "@/constants/theme";
import { useRegions } from "@/hooks/useRegions";
import { useSession } from "@/stores/session";
import type { ClubDetail, ClubJoinType } from "@/types/club";
import {
  clubChanges,
  initialFields,
  validateClub,
  type ClubFields,
} from "@/utils/clubForm";
import { pickPhoto, type Photo } from "@/utils/pickPhoto";
import { sportLabel, sportCodeOf } from "@/utils/post";
import Back from "../../image/club/back.svg";
import Add from "../../image/club/add.svg";
import RadioOff from "../../image/club/radioOff.svg";
import RadioOn from "../../image/club/radioOn.svg";

const methods: [ClubJoinType, string, string][] = [
  ["INSTANT", "바로 가입", "가입을 누르면 바로 멤버가 돼요."],
  ["APPROVAL", "승인 후 가입", "클럽장이나 운영진이 승인하면 멤버가 돼요."],
];

function Hint({ message }: { message?: string }) {
  return message ? (
    <Text accessibilityRole="alert" style={styles.error}>
      ! {message}
    </Text>
  ) : null;
}

function Label({ title, note }: { title: string; note?: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{title}</Text>
      <Text style={styles.note}>{note}</Text>
    </View>
  );
}

export function ClubForm({ club }: { club?: ClubDetail }) {
  const cache = useQueryClient();
  const generation = useSession((s) => s.generation);
  const sports = useSports();
  const regions = useRegions();
  const [original] = useState(club);
  const [fields, setFields] = useState(() => initialFields(club));
  const [settings, setSettings] = useState(false);
  const [picker, setPicker] = useState<"sport" | "city" | null>(null);
  const [city, setCity] = useState("");
  const [errors, setErrors] = useState<ReturnType<typeof validateClub>>({});
  const [notice, setNotice] = useState("");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [imageUrl, setImageUrl] = useState(club?.imageUrl ?? null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const stepTwo = !club && settings;
  const disablePrevention = usePreventRemove(busy || stepTwo, () => {
    if (!lock.current && stepTwo) setSettings(false);
  });

  const change = <K extends keyof ClubFields>(key: K, value: ClubFields[K]) => {
    setFields((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setNotice("");
  };
  const options = (sports.data ?? []).map((s) => ({
    code: s.code === s.name ? (sportCodeOf(s.name) ?? s.code) : s.code,
    name: s.name,
  }));
  if (!options.some((s) => s.code === "OTHER"))
    options.push({ code: "OTHER", name: "기타" });
  const cityOf = (label: string) => label.split(" ")[0];
  const cities = Array.from(
    new Set(regions.regions.map((r) => cityOf(r.label))),
  );
  const currentCity =
    city ||
    cityOf(
      regions.regions.find((r) => r.code === fields.region)?.label ?? "",
    ) ||
    cities[0];
  const districts = regions.regions.filter(
    (r) => cityOf(r.label) === currentCity,
  );
  const members = club?.memberCount ?? 1;
  const invalidCapacity =
    validateClub(fields, members).capacity || errors.capacity;
  const preview = photo?.uri ?? imageUrl;
  const choosePhoto = async () => {
    const selected = await pickPhoto();
    if (selected) {
      setPhoto(selected);
      setNotice("");
    }
  };

  const submit = async () => {
    if (lock.current) return;
    Keyboard.dismiss();
    const validation = validateClub(fields, members);
    const { capacity, ...basic } = validation;
    setErrors(validation);
    if (Object.keys(basic).length) {
      setSettings(false);
      list.current?.scrollTo({ y: 0 });
      return;
    }
    if (!club && !settings) {
      setSettings(true);
      list.current?.scrollTo({ y: 0 });
      return;
    }
    if (capacity) return;
    lock.current = true;
    setBusy(true);
    setNotice("");
    try {
      const url = photo ? await uploadClubImage(photo) : imageUrl;
      if (useSession.getState().generation !== generation) return;
      if (photo) {
        // 이름 중복 등으로 다시 제출해도 같은 사진을 다시 올리지 않는다.
        setImageUrl(url);
        setPhoto(null);
      }
      const changes = original ? clubChanges(original, fields, url) : null;
      const saved =
        club && changes
          ? Object.keys(changes).length
            ? await updateClub(club.clubId, changes)
            : club
          : await createClub({
              name: fields.name.trim(),
              sport: fields.sport,
              sportOther:
                fields.sport === "OTHER" ? fields.sportOther.trim() : null,
              region: fields.region,
              description: fields.description.trim() || null,
              capacity: Number(fields.capacity),
              joinType: fields.joinType,
              imageUrl: url,
            });
      if (useSession.getState().generation !== generation) return;
      // 상세 화면(clubs/[clubId])과 같은 키 ["club", id, loggedIn, generation]로 넣어야 돌아갔을 때 바로 보인다.
      const key = ["club", saved.clubId, true, generation];
      await cache.cancelQueries({ queryKey: key });
      if (useSession.getState().generation !== generation) return;
      cache.setQueryData(key, saved);
      void cache.invalidateQueries({ queryKey: ["clubs"] });
      setBusy(false);
      setSettings(false);
      disablePrevention();
      if (club) router.dismissTo(`/clubs/${saved.clubId}`);
      else router.replace(`/clubs/${saved.clubId}`);
    } catch (e) {
      const error = toApiError(e);
      if (error.code === "CLUB_NAME_DUPLICATED") {
        setErrors({ name: "이미 있는 이름이에요. 다른 이름을 써 주세요." });
        setSettings(false);
        list.current?.scrollTo({ y: 0 });
      } else if (
        error.code === "CLUB_CAPACITY_BELOW_MEMBERS" ||
        error.code === "INVALID_CLUB_CAPACITY"
      ) {
        setErrors({ capacity: error.message });
        if (club)
          void cache.invalidateQueries({
            queryKey: ["club", club.clubId],
          });
      } else setNotice(error.message);
      lock.current = false;
      setBusy(false);
    }
  };

  const picture = (
    <View style={styles.picture}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={preview ? "클럽 사진 변경" : "클럽 사진 추가"}
        onPress={choosePhoto}
      >
        {preview || club ? (
          <ClubThumbnail
            size={60}
            club={{
              clubId: club?.clubId ?? 0,
              name: fields.name,
              imageUrl: preview,
            }}
          />
        ) : (
          <View style={styles.add}>
            <Add />
          </View>
        )}
      </Pressable>
      {preview && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="클럽 사진 삭제"
          hitSlop={6}
          style={styles.remove}
          onPress={() => {
            setImageUrl(null);
            setPhoto(null);
          }}
        >
          <Text style={styles.cross}>×</Text>
        </Pressable>
      )}
    </View>
  );
  const back = () => {
    if (lock.current) return;
    if (stepTwo) setSettings(false);
    else if (router.canGoBack()) router.back();
    else router.replace("/clubs");
  };
  const optionsList =
    picker === "sport" ? options : cities.map((name) => ({ code: name, name }));
  const button = club ? "저장하기" : stepTwo ? "클럽 만들기" : "다음";
  const blocked = busy || ((!!club || stepTwo) && !!invalidCapacity);
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="뒤로"
          style={[styles.back, busy && styles.dim]}
          disabled={busy}
          onPress={back}
        >
          <Back />
        </Pressable>
        <ScrollView
          key={stepTwo ? "settings" : "basic"}
          ref={list}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          <Text style={styles.title}>
            {club ? "클럽 정보 수정" : "클럽 만들기"}
          </Text>
          <Text style={styles.subtitle}>
            {club
              ? "클럽장과 운영진이 바꿀 수 있어요."
              : stepTwo
                ? "인원과 가입 방식을 정해요."
                : "꾸준히 같이 운동할 사람을 모아요."}
          </Text>
          <View
            pointerEvents={busy ? "none" : "auto"}
            style={[styles.body, club && styles.compact, busy && styles.dim]}
          >
            {!club && (
              <Text style={styles.section}>
                {stepTwo ? "클럽 설정 · 2/2" : "기본 정보 · 1/2"}
              </Text>
            )}
            {!stepTwo && (
              <>
                <View style={styles.nameRow}>
                  {club && picture}
                  <View style={styles.flex}>
                    <Label
                      title="클럽 이름"
                      note={`${fields.name.length}/20`}
                    />
                    <TextInput
                      accessibilityLabel="클럽 이름"
                      editable={!busy}
                      style={[styles.input, !!errors.name && styles.invalid]}
                      placeholder="클럽 이름을 입력해 주세요"
                      value={fields.name}
                      onChangeText={(v) => change("name", v)}
                      maxLength={20}
                    />
                    <Hint message={errors.name} />
                  </View>
                </View>
                <View>
                  <Label title="운동 종목" />
                  <Pressable
                    accessibilityRole="button"
                    disabled={!!club}
                    style={styles.select}
                    onPress={() => setPicker("sport")}
                  >
                    <Text style={[styles.text, !!club && styles.note]}>
                      {fields.sport
                        ? (options.find((s) => s.code === fields.sport)?.name ??
                          sportLabel(fields.sport))
                        : "종목 선택"}
                    </Text>
                    <Text style={styles.help}>
                      {club ? "바꿀 수 없어요" : "다른 운동 선택 ›"}
                    </Text>
                  </Pressable>
                  {fields.sport === "OTHER" && (
                    <TextInput
                      accessibilityLabel="기타 종목 이름"
                      style={styles.input}
                      editable={!club && !busy}
                      placeholder="종목 이름 2~20자"
                      maxLength={20}
                      value={fields.sportOther}
                      onChangeText={(v) => change("sportOther", v)}
                    />
                  )}
                  {!club && (
                    <Text style={styles.help}>
                      클럽을 만든 뒤에는 바꿀 수 없어요.
                    </Text>
                  )}
                  <Hint message={errors.sport || errors.sportOther} />
                </View>
                <View>
                  <Pressable
                    accessibilityRole="button"
                    hitSlop={6}
                    onPress={() => setPicker("city")}
                  >
                    <Label
                      title="활동 지역"
                      note={`${currentCity || "시·도 선택"} ▾`}
                    />
                  </Pressable>
                  <View style={styles.chips}>
                    {districts.map((item) => {
                      const on = item.code === fields.region;
                      return (
                        <Pressable
                          key={item.code}
                          accessibilityRole="button"
                          accessibilityState={{ selected: on }}
                          hitSlop={3}
                          style={[styles.chip, on && styles.dark]}
                          onPress={() => change("region", item.code)}
                        >
                          <Text style={[styles.chipText, on && styles.white]}>
                            {item.label.split(" ").slice(1).join(" ") ||
                              item.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <Hint message={errors.region} />
                </View>
                <View>
                  <Label
                    title="소개 (선택)"
                    note={`${fields.description.length}/150`}
                  />
                  <TextInput
                    accessibilityLabel="클럽 소개"
                    editable={!busy}
                    multiline
                    textAlignVertical="top"
                    style={[styles.about, !!club && styles.short]}
                    maxLength={150}
                    value={fields.description}
                    placeholder="함께할 운동과 클럽을 소개해 주세요."
                    onChangeText={(v) => change("description", v)}
                  />
                  <Hint message={errors.description} />
                </View>
              </>
            )}
            {stepTwo && (
              <View>
                <Label title="클럽 사진 (선택)" note="1장" />
                {picture}
              </View>
            )}
            {(club || stepTwo) && (
              <>
                <View>
                  <Label title="정원 (클럽장 포함)" note="2~100명" />
                  <View
                    style={[
                      styles.capacity,
                      !!invalidCapacity && styles.invalid,
                    ]}
                  >
                    <TextInput
                      accessibilityLabel="클럽 정원"
                      editable={!busy}
                      style={[
                        styles.number,
                        { width: Math.max(20, fields.capacity.length * 9 + 2) },
                      ]}
                      keyboardType="number-pad"
                      maxLength={3}
                      value={fields.capacity}
                      onChangeText={(v) =>
                        change("capacity", v.replace(/\D/g, ""))
                      }
                    />
                    <Text style={[styles.text, styles.flex]}>명</Text>
                    {[-1, 1].map((delta) => (
                      <Pressable
                        key={delta}
                        accessibilityRole="button"
                        accessibilityLabel={
                          delta < 0 ? "정원 줄이기" : "정원 늘리기"
                        }
                        hitSlop={5}
                        style={styles.round}
                        onPress={() =>
                          change(
                            "capacity",
                            String(
                              Math.min(
                                100,
                                Math.max(2, Number(fields.capacity) + delta),
                              ),
                            ),
                          )
                        }
                      >
                        <Text style={styles.text}>{delta < 0 ? "−" : "+"}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <Hint message={invalidCapacity} />
                </View>
                <View>
                  <Label title="가입 방식" />
                  {methods.map(([value, label, detail]) => {
                    const on = fields.joinType === value;
                    return (
                      <Pressable
                        key={value}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: on }}
                        style={[styles.method, on && styles.selected]}
                        onPress={() => change("joinType", value)}
                      >
                        {on ? <RadioOn /> : <RadioOff />}
                        <View style={styles.flex}>
                          <Text style={styles.methodTitle}>{label}</Text>
                          <Text style={styles.help}>{detail}</Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )}
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <Hint message={notice} />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: blocked, busy }}
            disabled={blocked}
            onPress={submit}
            style={[styles.button, blocked && styles.disabled]}
          >
            <Text style={[styles.cta, blocked && styles.note]}>
              {busy ? (club ? "저장하는 중…" : "만드는 중…") : button}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
      <Modal
        visible={picker !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setPicker(null)}
      >
        <View style={styles.overlay}>
          <Pressable
            accessibilityLabel="닫기"
            style={styles.flex}
            onPress={() => setPicker(null)}
          />
          <SafeAreaView edges={["bottom"]} style={styles.sheet}>
            <Text style={styles.section}>
              {picker === "sport" ? "운동 종목" : "시·도 선택"}
            </Text>
            <ScrollView>
              {(picker === "sport" ? sports : regions).isPending && (
                <ActivityIndicator />
              )}
              {(picker === "sport" ? sports : regions).isError && (
                <Pressable
                  onPress={() =>
                    picker === "sport" ? sports.refetch() : regions.refetch()
                  }
                >
                  <Text style={styles.option}>목록 다시 불러오기</Text>
                </Pressable>
              )}
              {optionsList.map((o) => (
                <Pressable
                  key={o.code}
                  accessibilityRole="button"
                  onPress={() => {
                    if (picker === "sport") change("sport", o.code);
                    else if (o.code !== currentCity) {
                      setCity(o.code);
                      change("region", "");
                    }
                    setPicker(null);
                  }}
                >
                  <Text style={styles.option}>
                    {o.name}
                    {(picker === "sport" ? fields.sport : currentCity) ===
                    o.code
                      ? "  ✓"
                      : ""}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const ink = "#131517",
  muted = "#7A8189",
  surface = "#F7F8FA";
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  flex: { flex: 1 },
  back: {
    width: 48,
    height: 40,
    marginLeft: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  content: { paddingHorizontal: 22, paddingBottom: 10 },
  title: {
    fontSize: 22,
    lineHeight: 27,
    fontWeight: "800",
    letterSpacing: -0.6,
    color: ink,
  },
  subtitle: { fontSize: 12, lineHeight: 16, color: muted, marginTop: 8 },
  body: { marginTop: 28, gap: 20 },
  compact: { marginTop: 12, gap: 10 },
  section: { fontSize: 16, fontWeight: "800", color: ink },
  dim: { opacity: 0.45 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: { fontSize: 11, lineHeight: 14, fontWeight: "600", color: muted },
  note: { fontSize: 10, color: "#A0A6AD" },
  nameRow: { flexDirection: "row", gap: 14, alignItems: "center" },
  input: {
    minHeight: 36,
    fontSize: 13,
    paddingVertical: 7,
    paddingHorizontal: 0,
    color: ink,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  invalid: { borderColor: colors.danger },
  error: { color: "#D82B30", fontSize: 12, marginTop: 5 },
  text: { fontSize: 13, color: ink },
  help: { fontSize: 11, color: muted, lineHeight: 16 },
  select: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 42,
    borderRadius: 14,
    paddingHorizontal: 14,
    marginTop: 7,
    marginBottom: 4,
    backgroundColor: surface,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 7 },
  chip: {
    minWidth: 52,
    paddingHorizontal: 13,
    minHeight: 30,
    borderRadius: 16,
    backgroundColor: surface,
    alignItems: "center",
    justifyContent: "center",
  },
  dark: { backgroundColor: ink },
  white: { color: colors.white },
  chipText: { fontSize: 11, color: "#48515D" },
  about: {
    marginTop: 7,
    minHeight: 92,
    borderRadius: 14,
    padding: 14,
    paddingTop: 12,
    backgroundColor: surface,
    fontSize: 13,
    color: ink,
  },
  short: { minHeight: 66 },
  picture: { alignSelf: "flex-start", marginTop: 6 },
  add: {
    width: 69,
    height: 60,
    borderRadius: 12,
    backgroundColor: surface,
    alignItems: "center",
    justifyContent: "center",
  },
  remove: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: ink,
    justifyContent: "center",
    alignItems: "center",
  },
  cross: { fontSize: 16, color: colors.white },
  capacity: {
    flexDirection: "row",
    alignItems: "center",
    height: 46,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  number: { fontSize: 14, height: 42, color: ink, padding: 0 },
  round: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: surface,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 12,
  },
  method: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderRadius: 14,
    backgroundColor: surface,
    minHeight: 50,
    marginTop: 8,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderWidth: 1.3,
    borderColor: surface,
  },
  selected: { backgroundColor: colors.white, borderColor: ink },
  methodTitle: { fontSize: 13, fontWeight: "700", color: ink },
  footer: { paddingHorizontal: 22, paddingBottom: 12, gap: 8 },
  button: {
    minHeight: 44,
    borderRadius: 14,
    backgroundColor: ink,
    justifyContent: "center",
    alignItems: "center",
  },
  disabled: { backgroundColor: colors.line },
  cta: { color: colors.white, fontSize: 13, fontWeight: "700" },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: colors.white,
    maxHeight: "72%",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 22,
    gap: 12,
  },
  option: {
    paddingVertical: 14,
    color: ink,
    fontSize: 15,
    borderBottomColor: colors.line,
    borderBottomWidth: 1,
  },
});
