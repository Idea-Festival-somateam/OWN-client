import { chatApi, USE_CHAT_MOCK } from "@/api/client";
import { mockChat } from "@/api/mockChat";

// 1:1 메시지 요청 (own-docs contracts/api/06-chat.md). 상대가 수락해야 1:1 방이 열린다.

type Person = {
  userId: number;
  nickname: string;
  profileImageUrl: string | null;
};

export type ReceivedRequest = {
  requestId: number;
  sender: Person;
  content: string;
  createdAt: string;
};

export type MessageRequest = ReceivedRequest & {
  receiver: Person;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED";
  /** 수락됐을 때만 있다 */
  roomId: number | null;
};

export type ReceivedRequestPage = {
  content: ReceivedRequest[];
  nextCursor: string | null;
  hasNext: boolean;
};

const PATH = "/v1/chat/message-requests";

export async function sendMessageRequest(receiverId: number, content: string) {
  if (USE_CHAT_MOCK) return mockChat.sendRequest(receiverId);
  await chatApi.post(PATH, { receiverId, content });
}

/** 받은 요청 중 대기 중인 것만, 최신순 */
export async function getReceivedRequests(
  cursor: string | null,
): Promise<ReceivedRequestPage> {
  if (USE_CHAT_MOCK)
    return {
      content: await mockChat.receivedRequests(),
      nextCursor: null,
      hasNext: false,
    };
  const { data } = await chatApi.get<ReceivedRequestPage>(`${PATH}/received`, {
    params: { cursor: cursor ?? undefined },
  });
  return data;
}

export async function getReceivedRequestCount(): Promise<number> {
  if (USE_CHAT_MOCK) return (await mockChat.receivedRequests()).length;
  const { data } = await chatApi.get<{ count: number }>(
    `${PATH}/received/count`,
  );
  return data.count;
}

export async function getMessageRequest(
  requestId: number,
): Promise<MessageRequest> {
  if (USE_CHAT_MOCK) return mockChat.request(requestId);
  return (await chatApi.get<MessageRequest>(`${PATH}/${requestId}`)).data;
}

/** 열린 1:1 방 번호를 돌려준다 */
export async function acceptMessageRequest(requestId: number): Promise<number> {
  if (USE_CHAT_MOCK) return mockChat.acceptRequest(requestId);
  const { data } = await chatApi.post<{ roomId: number }>(
    `${PATH}/${requestId}/accept`,
  );
  return data.roomId;
}

export async function rejectMessageRequest(requestId: number) {
  if (USE_CHAT_MOCK) return mockChat.rejectRequest(requestId);
  await chatApi.post(`${PATH}/${requestId}/reject`);
}
