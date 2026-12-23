import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { getClubs, getMyClubs, getRecommendedClubs } from "@/api/clubs";
import { useSports } from "@/api/usePosts";
import { ClubCard, ROLE_LABEL } from "@/components/ClubCard";
import { ExploreTabs } from "@/components/ExploreTabs";
import { ListStatus } from "@/components/ListStatus";
import BottomNavigation from "@/components/navigation/BottomNavigation";
import { colors } from "@/constants/theme";
import { useRegions } from "@/hooks/useRegions";
import { useSession } from "@/stores/session";
import type { ClubSummary, MyClubItem } from "@/types/club";
import { sportCodeOf } from "@/utils/post";

import SearchIcon from "../../../image/search Icon.svg";

type Tab = "all" | "recommended" | "mine";
type Option = { value: string; label: string };

const TABS: [Tab, string][] = [
  ["all", "전체"],
  ["recommended", "맞춤 추천"],
  ["mine", "내 클럽"],
];

const PAGE_SIZE = 20;

/** 클럽 찾아보기 (피그마 클럽 02~06). 비회원은 전체 목록과 검색만 쓴다 */
export default function ClubsScreen() {
  const insets = useSafeAreaInsets();
  const loggedIn = useSession((s) => s.isLoggedIn);
  const generation = useSession((s) => s.generation);
  const { labelOf, regions } = useRegions();
  const sports = useSports().data ?? [];

  const [tab, setTab] = useState<Tab>("all");
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [sport, setSport] = useState<string | null>(null);
  const [region, setRegion] = useState<string | null>(null);
  const [picker, setPicker] = useState<"sport" | "region" | null>(null);

  // 입력이 멈추면 검색한다. 검색은 전체 목록에서 한다.
  useEffect(() => {
    const timer = setTimeout(() => setQ(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const current: Tab = loggedIn ? tab : "all";
  const open = (club: ClubSummary) => router.push(`/clubs/${club.clubId}`);

  const all = useInfiniteQuery({
    queryKey: ["clubs", { q, sport, region }],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      getClubs({
        q: q || undefined,
        sport: sport ?? undefined,
        region: region ?? undefined,
        page: pageParam,
        size: PAGE_SIZE,
      }),
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
    enabled: current === "all",
  });

  const recommended = useInfiniteQuery({
    queryKey: ["clubs", "recommended", generation],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => getRecommendedClubs(pageParam, PAGE_SIZE),
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
    enabled: loggedIn && current === "recommended",
  });

  // 내 클럽은 많지 않아서 첫 페이지(최대 50개)만 받는다.
  const joined = useQuery({
    queryKey: ["clubs", "mine", "JOINED", generation],
    queryFn: () => getMyClubs("JOINED", 0, 50),
    enabled: loggedIn && current === "mine",
  });
  const pending = useQuery({
    queryKey: ["clubs", "mine", "PENDING", generation],
    queryFn: () => getMyClubs("PENDING", 0, 50),
    enabled: loggedIn && current === "mine",
  });

  const sportOptions: Option[] = sports
    // 가짜 서버는 종목 code에 한글 이름을 준다. 모임 탐색처럼 이름으로 서버 코드를 찾는다.
    .map((s) => ({ value: sportCodeOf(s.name) ?? s.code, label: s.name }))
    .filter((s) => s.value !== "OTHER");
  const regionOptions: Option[] = regions.map((r) => ({
    value: r.code,
    label: r.label,
  }));
  const sportName = sportOptions.find((o) => o.value === sport)?.label;
  const regionName = region ? labelOf(region).split(" ").at(-1) : undefined;

  const list = current === "recommended" ? recommended : all;
  const clubs = list.data?.pages.flatMap((p) => p.content) ?? [];
  const total = all.data?.pages[0]?.totalElements ?? 0;
  const filtered = !!(q || sport || region);

  const resetFilters = () => {
    setText("");
    setQ("");
    setSport(null);
    setRegion(null);
  };

  const header = (
    <View>
      {current === "all" && (
        <View style={styles.listHead}>
          <Text style={styles.heading}>
            {all.data ? `클럽 ${total}개` : "클럽"}
          </Text>
          <View style={styles.filters}>
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => setPicker("sport")}
            >
              <Text style={[styles.filter, sport && styles.filterOn]}>
                {sportName ?? "종목 전체"} ▾
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => setPicker("region")}
            >
              <Text style={[styles.filter, region && styles.filterOn]}>
                {regionName ?? "지역 전체"} ▾
              </Text>
            </Pressable>
          </View>
        </View>
      )}
      {current === "recommended" && (
        <Text style={[styles.heading, styles.headingGap]}>
          나에게 맞는 클럽
        </Text>
      )}
    </View>
  );

  const empty =
    current === "all" ? (
      list.isSuccess ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyTitle}>
            {filtered ? "찾는 클럽이 없어요" : "아직 클럽이 없어요"}
          </Text>
          <Text style={styles.emptyText}>
            {filtered
              ? "이름이나 조건을 바꿔서 찾아보세요."
              : "곧 새로운 클럽이 생길 거예요."}
          </Text>
          {filtered && (
            <Pressable accessibilityRole="button" onPress={resetFilters}>
              <Text style={styles.emptyLink}>조건 초기화 ›</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <ListStatus
          loading={list.isPending}
          error={list.error}
          emptyText=""
          onRetry={list.refetch}
        />
      )
    ) : (
      <ListStatus
        loading={list.isPending}
        error={list.error}
        emptyText={
          "관심 종목과 활동 지역에 맞는 클럽이 아직 없어요.\n프로필에서 관심 종목과 지역을 정해 보세요."
        }
        onRetry={list.refetch}
      />
    );

  const footer = (
    <View>
      {list.isFetchingNextPage && <ActivityIndicator style={styles.more} />}
      {current === "recommended" && clubs.length > 0 && (
        <Text style={styles.note}>
          관심 종목과 활동 지역에 맞는 클럽이에요.{"\n"}프로필에서 바꿀 수
          있어요.
        </Text>
      )}
      {!loggedIn && (
        <Pressable
          accessibilityRole="button"
          style={styles.loginBanner}
          onPress={() =>
            router.push({
              pathname: "/login-required",
              params: { returnTo: "/clubs" },
            })
          }
        >
          <View style={styles.flex}>
            <Text style={styles.loginTitle}>
              로그인하고 클럽에 가입해 보세요
            </Text>
            <Text style={styles.loginText}>
              나에게 맞는 클럽도 추천해 드려요.
            </Text>
          </View>
          <Text style={styles.loginArrow}>›</Text>
        </Pressable>
      )}
    </View>
  );

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />

      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>클럽 찾아보기</Text>
          {loggedIn && (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.push("/clubs/create")}>
              <Text style={styles.create}>+ 클럽 만들기</Text>
            </Pressable>
          )}
        </View>
        <Text style={styles.subtitle}>
          같은 운동을 꾸준히 함께할 클럽을 찾아요.
        </Text>

        <ExploreTabs active="clubs" />

        <View style={styles.searchBox}>
          <SearchIcon width={19} height={19} />
          <TextInput
            style={styles.searchInput}
            placeholder="클럽 이름 검색"
            placeholderTextColor="#A2A8B1"
            value={text}
            onChangeText={(value) => {
              setText(value);
              if (value) setTab("all");
            }}
            returnKeyType="search"
            accessibilityLabel="클럽 이름 검색"
          />
          {!!text && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="검색어 지우기"
              hitSlop={10}
              onPress={() => setText("")}
            >
              <Text style={styles.clear}>✕</Text>
            </Pressable>
          )}
        </View>

        {loggedIn && (
          <View style={styles.tabs}>
            {TABS.map(([value, label]) => (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityState={{ selected: current === value }}
                style={[styles.chip, current === value && styles.chipOn]}
                onPress={() => setTab(value)}
              >
                <Text
                  style={[
                    styles.chipText,
                    current === value && styles.chipTextOn,
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {current === "mine" ? (
        <ScrollView contentContainerStyle={styles.listContent}>
          <MyClubSection
            title="가입한 클럽"
            query={joined}
            emptyText="아직 가입한 클럽이 없어요."
            labelOf={labelOf}
            onOpen={open}
          />
          <MyClubSection
            title="신청 중"
            query={pending}
            emptyText="기다리는 가입 신청이 없어요."
            labelOf={labelOf}
            onOpen={open}
          />
        </ScrollView>
      ) : (
        <FlatList
          data={clubs}
          keyExtractor={(club) => String(club.clubId)}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={header}
          ListEmptyComponent={empty}
          ListFooterComponent={footer}
          renderItem={({ item }) => (
            <ClubCard
              club={item}
              regionLabel={labelOf(item.region)}
              onPress={() => open(item)}
            />
          )}
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (list.hasNextPage && !list.isFetchingNextPage)
              void list.fetchNextPage();
          }}
        />
      )}

      <View style={{ paddingBottom: Math.max(insets.bottom, 6) }}>
        <BottomNavigation activeTab="search" />
      </View>

      <OptionSheet
        visible={picker !== null}
        title={picker === "sport" ? "종목" : "지역"}
        allLabel={picker === "sport" ? "종목 전체" : "지역 전체"}
        options={picker === "sport" ? sportOptions : regionOptions}
        selected={picker === "sport" ? sport : region}
        onSelect={(value) => {
          if (picker === "sport") setSport(value);
          else setRegion(value);
          setPicker(null);
        }}
        onClose={() => setPicker(null)}
      />
    </View>
  );
}

/** 내 클럽 탭의 한 묶음 (가입한 클럽 / 신청 중) */
function MyClubSection({
  title,
  query,
  emptyText,
  labelOf,
  onOpen,
}: {
  title: string;
  query: {
    data?: { content: MyClubItem[]; totalElements: number };
    isPending: boolean;
    error: unknown;
    refetch: () => unknown;
  };
  emptyText: string;
  labelOf: (code: string) => string;
  onOpen: (club: ClubSummary) => void;
}) {
  const items = query.data?.content ?? [];
  return (
    <View style={styles.section}>
      <Text style={styles.heading}>
        {title}
        {query.data ? ` ${query.data.totalElements}` : ""}
      </Text>
      {items.length === 0 ? (
        <ListStatus
          loading={query.isPending}
          error={query.error}
          emptyText={emptyText}
          onRetry={() => void query.refetch()}
        />
      ) : (
        items.map((item) => {
          const request = item.joinRequest;
          return (
            <ClubCard
              key={item.club.clubId}
              club={item.club}
              regionLabel={labelOf(item.club.region)}
              onPress={() => onOpen(item.club)}
              detail={
                request
                  ? `${formatDay(request.expiresAt)}에 신청 만료`
                  : undefined
              }
              badge={
                request
                  ? { label: "신청 중", tone: "dark" }
                  : item.myRole !== "NONE"
                    ? {
                        label: ROLE_LABEL[item.myRole],
                        tone: item.myRole === "LEADER" ? "accent" : "plain",
                      }
                    : undefined
              }
            />
          );
        })
      )}
    </View>
  );
}

const formatDay = (iso: string) => {
  const date = new Date(iso);
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
};

/** 종목·지역 하나를 고르는 시트 */
function OptionSheet({
  visible,
  title,
  allLabel,
  options,
  selected,
  onSelect,
  onClose,
}: {
  visible: boolean;
  title: string;
  allLabel: string;
  options: Option[];
  selected: string | null;
  onSelect: (value: string | null) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const rows: { value: string | null; label: string }[] = [
    { value: null, label: allLabel },
    ...options,
  ];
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
          <Text style={styles.sheetTitle}>{title}</Text>
          <ScrollView style={styles.sheetList}>
            {rows.map((row) => {
              const on = row.value === selected;
              return (
                <Pressable
                  key={row.value ?? "all"}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  style={styles.sheetRow}
                  onPress={() => onSelect(row.value)}
                >
                  <Text style={[styles.sheetText, on && styles.sheetTextOn]}>
                    {row.label}
                  </Text>
                  {on && <Text style={styles.sheetCheck}>✓</Text>}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  flex: { flex: 1 },
  header: { paddingHorizontal: 28, backgroundColor: colors.white },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" },
  create: { fontSize: 14, fontWeight: "700", color: colors.text, paddingVertical: 8 },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.text,
    letterSpacing: -0.7,
  },
  subtitle: {
    fontSize: 13,
    color: colors.subText,
    marginTop: 9,
    marginBottom: 16,
  },
  searchBox: {
    height: 48,
    borderRadius: 15,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
  },
  searchInput: { flex: 1, marginLeft: 12, fontSize: 14, color: colors.text },
  clear: { fontSize: 14, color: colors.subText },
  tabs: { flexDirection: "row", gap: 8, marginTop: 12, marginBottom: 4 },
  chip: {
    height: 34,
    paddingHorizontal: 16,
    borderRadius: 17,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  chipOn: { backgroundColor: colors.text },
  chipText: { fontSize: 13, fontWeight: "600", color: colors.subText },
  chipTextOn: { color: colors.white },
  listContent: { paddingHorizontal: 28, paddingBottom: 24, flexGrow: 1 },
  listHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
    marginBottom: 4,
  },
  heading: { fontSize: 16, fontWeight: "800", color: colors.text },
  headingGap: { marginTop: 16, marginBottom: 4 },
  filters: { flexDirection: "row", gap: 14 },
  filter: { fontSize: 12, color: colors.subText },
  filterOn: { color: colors.text, fontWeight: "700" },
  section: { marginTop: 16, marginBottom: 8 },
  emptyBox: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingVertical: 36,
    paddingHorizontal: 20,
    marginTop: 16,
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  emptyText: { fontSize: 13, color: colors.subText, textAlign: "center" },
  emptyLink: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
    marginTop: 6,
  },
  more: { marginVertical: 16 },
  note: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.subText,
    marginTop: 16,
  },
  loginBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.accentSoft,
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 16,
    marginTop: 20,
  },
  loginTitle: { fontSize: 13, fontWeight: "700", color: colors.text },
  loginText: { fontSize: 12, color: colors.subText, marginTop: 4 },
  loginArrow: { fontSize: 18, color: colors.subText, marginLeft: 8 },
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
    paddingTop: 24,
    maxHeight: "70%",
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.text,
    marginBottom: 8,
  },
  sheetList: { flexGrow: 0 },
  sheetRow: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  sheetText: { fontSize: 15, color: colors.text },
  sheetTextOn: { fontWeight: "700" },
  sheetCheck: { fontSize: 15, fontWeight: "700", color: colors.accent },
});
