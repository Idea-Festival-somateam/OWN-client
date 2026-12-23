import { Redirect } from "expo-router";
import { ClubForm } from "@/components/ClubForm";
import { useSession } from "@/stores/session";

export default function CreateClubScreen() {
  const { ready, isLoggedIn, generation } = useSession();
  if (!ready) return null;
  if (!isLoggedIn)
    return (
      <Redirect
        href={{
          pathname: "/login-required",
          params: { returnTo: "/clubs/create" },
        }}
      />
    );
  return <ClubForm key={generation} />;
}
