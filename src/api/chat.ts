import { chatApi, USE_CHAT_MOCK } from "@/api/client";
import { mockChat } from "@/api/mockChat";
import type { ChatMessage, ChatRoom } from "@/types/chat";

// 주의: 경로와 모양은 아직 임시다. 명세 '6. 채팅 (Nest)'에 맞춰 곧 바꾼다.
// 실시간 수신(Socket.IO)은 그 뒤에 붙이고, 지금은 몇 초마다 다시 불러온다.
export async function getRooms(): Promise<ChatRoom[]> {
  if (USE_CHAT_MOCK) return mockChat.rooms();
  const { data } = await chatApi.get<ChatRoom[]>("/v1/chats/rooms");
  return data;
}

export async function getRoom(roomId: number): Promise<ChatRoom> {
  if (USE_CHAT_MOCK) return mockChat.room(roomId);
  const { data } = await chatApi.get<ChatRoom>(`/v1/chats/rooms/${roomId}`);
  return data;
}

/** 오래된 것부터 순서대로 */
export async function getMessages(roomId: number): Promise<ChatMessage[]> {
  if (USE_CHAT_MOCK) return mockChat.messages(roomId);
  const { data } = await chatApi.get<ChatMessage[]>(
    `/v1/chats/rooms/${roomId}/messages`,
  );
  return data;
}

export async function markRead(roomId: number) {
  if (USE_CHAT_MOCK) return mockChat.read(roomId);
  await chatApi.post(`/v1/chats/rooms/${roomId}/read`);
}

export async function sendMessage(roomId: number, content: string) {
  if (USE_CHAT_MOCK) return mockChat.send(roomId, content);
  await chatApi.post(`/v1/chats/rooms/${roomId}/messages`, { content });
}

export async function deleteMessage(roomId: number, messageId: number) {
  if (USE_CHAT_MOCK) return mockChat.remove(roomId, messageId);
  await chatApi.delete(`/v1/chats/rooms/${roomId}/messages/${messageId}`);
}

export async function openDirectRoom(userId: number): Promise<number> {
  if (USE_CHAT_MOCK) return mockChat.openDirect(userId);
  const { data } = await chatApi.post<{ roomId: number }>(
    "/v1/chats/rooms/direct",
    { userId },
  );
  return data.roomId;
}
