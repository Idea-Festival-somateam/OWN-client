import { BottomSheet, SheetBody, SheetTitle } from "@/components/BottomSheet";
import { Button } from "@/components/Button";
import { useClubRoomNoticeStore } from "@/stores/clubRoomNotice";
import { withSubject } from "@/utils/josa";

/** 클럽에서 강퇴됐거나 클럽이 해체됐다는 안내 (피그마 클럽 39, 40) */
export function ClubRoomNoticeSheet() {
  const { notice, clear } = useClubRoomNoticeStore();
  const kicked = notice?.reason === "CLUB_KICKED";
  return (
    <BottomSheet visible={!!notice} onClose={clear}>
      {notice && (
        <>
          <SheetTitle>
            {kicked
              ? `${notice.clubName}에서 강퇴됐어요`
              : `${withSubject(notice.clubName)} 해체됐어요`}
          </SheetTitle>
          <SheetBody>
            {kicked
              ? "클럽 채팅방에서 나오게 됐고 이전 대화는 볼 수 없어요.\n강퇴 목록에서 풀리면 다시 가입할 수 있어요."
              : "클럽 채팅방이 닫혀서 이전 대화는 볼 수 없어요."}
          </SheetBody>
          <Button label="확인" onPress={clear} />
        </>
      )}
    </BottomSheet>
  );
}
