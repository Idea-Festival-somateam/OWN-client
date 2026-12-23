import { BottomSheet, SheetBody, SheetTitle } from "@/components/BottomSheet";
import { Button } from "@/components/Button";
import {
  type ClubRoomNotice,
  useClubRoomNoticeStore,
} from "@/stores/clubRoomNotice";
import { withSubject } from "@/utils/josa";

function textOf({ reason, roomTitle }: ClubRoomNotice) {
  switch (reason) {
    case "CLUB_KICKED":
      return {
        title: `${roomTitle}에서 강퇴됐어요`,
        body: "클럽 채팅방에서 나오게 됐고 이전 대화는 볼 수 없어요.\n강퇴 목록에서 풀리면 다시 가입할 수 있어요.",
      };
    case "CLUB_DISBANDED":
      return {
        title: `${withSubject(roomTitle)} 해체됐어요`,
        body: "클럽 채팅방이 닫혀서 이전 대화는 볼 수 없어요.",
      };
    case "ALLIANCE_ENDED":
      return {
        title: "클럽 연합이 풀렸어요",
        body: `${roomTitle} 채팅방이 닫혀서 이전 대화는 볼 수 없어요.`,
      };
    case "ALLIANCE_LEFT":
      return {
        title: "연합 채팅방에서 나오게 됐어요",
        body: "연합 채팅방은 클럽장과 운영진만 쓸 수 있어요.\n이전 대화는 볼 수 없어요.",
      };
  }
}

/** 클럽이나 연합 채팅방에서 나오게 된 이유 (피그마 클럽 39, 40) */
export function ClubRoomNoticeSheet() {
  const { notice, clear } = useClubRoomNoticeStore();
  const text = notice && textOf(notice);
  return (
    <BottomSheet visible={!!notice} onClose={clear}>
      {text && (
        <>
          <SheetTitle>{text.title}</SheetTitle>
          <SheetBody>{text.body}</SheetBody>
          <Button label="확인" onPress={clear} />
        </>
      )}
    </BottomSheet>
  );
}
