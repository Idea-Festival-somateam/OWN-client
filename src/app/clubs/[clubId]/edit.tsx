import { useQuery } from "@tanstack/react-query";
import { Redirect, useLocalSearchParams } from "expo-router";
import { Text } from "react-native";
import { getClub } from "@/api/clubs";
import { ClubForm } from "@/components/ClubForm";
import { ListStatus } from "@/components/ListStatus";
import { Screen } from "@/components/Screen";
import { useSession } from "@/stores/session";
import { canEditClub } from "@/utils/clubForm";

export default function EditClubScreen() {
  const { clubId } = useLocalSearchParams<{ clubId: string }>();
  const id = Number(clubId);
  const valid = Number.isSafeInteger(id) && id > 0;
  const { ready, isLoggedIn, generation } = useSession();
  const club = useQuery({
    // 상세 화면과 같은 키. 로그인해야 열리는 화면이라 loggedIn 자리는 true다.
    queryKey: ["club", id, true, generation],
    queryFn: () => getClub(id),
    enabled: valid && isLoggedIn,
    retry: false,
  });
  if (!ready) return null;
  if (!valid)
    return (
      <Screen back>
        <Text>클럽을 찾을 수 없어요.</Text>
      </Screen>
    );
  if (!isLoggedIn)
    return (
      <Redirect
        href={{
          pathname: "/login-required",
          params: { returnTo: `/clubs/${id}/edit` },
        }}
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
  if (!canEditClub(club.data.myRole)) return <Redirect href={`/clubs/${id}`} />;
  return <ClubForm key={`${generation}-${id}`} club={club.data} />;
}
