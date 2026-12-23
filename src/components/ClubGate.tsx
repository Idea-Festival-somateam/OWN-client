import { useQuery } from "@tanstack/react-query";
import { Redirect, useLocalSearchParams, usePathname } from "expo-router";
import type { ReactNode } from "react";

import { getClub } from "@/api/clubs";
import { ListStatus } from "@/components/ListStatus";
import { Screen } from "@/components/Screen";
import { useSession } from "@/stores/session";
import type { ClubDetail } from "@/types/club";
import { canEditClub } from "@/utils/clubForm";

/**
 * 클럽 멤버나 클럽장·운영진만 보는 화면의 문. 권한이 없으면 클럽 상세로 보낸다.
 * 화면을 보는 동안 강퇴되거나 역할이 바뀌어도 상세를 새로 받으면 여기서 걸린다.
 */
export function ClubGate({
  need,
  children,
}: {
  need: "member" | "staff" | "leader";
  children: (club: ClubDetail) => ReactNode;
}) {
  const { clubId } = useLocalSearchParams<{ clubId: string }>();
  const id = Number(clubId);
  const valid = Number.isSafeInteger(id) && id > 0;
  const path = usePathname();
  const { ready, isLoggedIn, generation } = useSession();
  const club = useQuery({
    // 상세 화면과 같은 키. 로그인해야 열리는 화면이라 loggedIn 자리는 true다.
    queryKey: ["club", id, true, generation],
    queryFn: () => getClub(id),
    enabled: valid && isLoggedIn,
    retry: false,
  });

  if (!ready) return null;
  if (!valid) return <Redirect href="/clubs" />;
  if (!isLoggedIn)
    return (
      <Redirect
        href={{ pathname: "/login-required", params: { returnTo: path } }}
      />
    );
  if (!club.data)
    return (
      <Screen back>
        <ListStatus
          loading={club.isPending}
          error={club.error}
          emptyText="클럽을 찾을 수 없어요."
          onRetry={club.refetch}
        />
      </Screen>
    );
  const role = club.data.myRole;
  const allowed =
    need === "leader"
      ? role === "LEADER"
      : need === "staff"
        ? canEditClub(role)
        : role !== null && role !== "NONE";
  if (!allowed) return <Redirect href={`/clubs/${id}`} />;
  return <>{children(club.data)}</>;
}
