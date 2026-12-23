import { InfoBox } from "@/components/InfoBox";
import { Screen } from "@/components/Screen";

// AI에 보내는 것은 own-docs PRD-v2-club.md BR-109의 표를 따른다.
const ITEMS = [
  {
    title: "참가자 댓글",
    body: "저장하기 전에 AI가 검사해요. 걸리면 저장되지 않아요.\n댓글 글만 보내고 닉네임은 보내지 않아요.",
  },
  {
    title: "단체 채팅 (모임·클럽·연합)",
    body: "보낸 뒤 AI가 검사해요. 걸리면 가려진 메시지로 바뀌어요.\n메시지 글만 보내고 닉네임은 보내지 않아요.",
  },
  { title: "1:1 채팅과 메시지 요청", body: "AI에 보내지 않아요." },
  {
    title: "홍보 문구",
    body: "AI가 모집글 내용만 보고 초안을 써요.\n홍보를 받는 사람의 정보는 보내지 않아요.",
  },
  {
    title: "영상 등급",
    body: "영상은 휴대폰 밖으로 나가지 않아요. 뽑은 사진만 보내고, 분석이 끝나면 바로 지워요.",
  },
  {
    title: "걸린 글 보관",
    body: "해제 요청을 판단하려고 30일 보관한 뒤 지워요.",
  },
];

/** AI 사용 안내 (피그마 검사 15). 가입하는 중에도 볼 수 있다 */
export default function AiGuideScreen() {
  return (
    <Screen
      back
      title="AI 사용 안내"
      description="OWN이 AI를 쓰는 곳과 보내는 내용이에요."
    >
      {ITEMS.map((item) => (
        <InfoBox key={item.title} title={item.title} body={item.body} />
      ))}
    </Screen>
  );
}
