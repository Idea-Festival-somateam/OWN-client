import { api, USE_MOCK } from "@/api/client";
import { mockChat } from "@/api/mockChat";
import type { ChatMessage, ChatRoom } from "@/types/chat";

// 주의: 명세 '6. 채팅 (Nest)'을 받기 전까지 경로와 모양은 모두 임시다.
// 실시간 수신(Socket.IO)은 명세를 받은 뒤 붙이고, 지금은 몇 초마다 다시 불러온다.
// 이전 대화 더 불러오기(cursor)도 명세를 받은 뒤 붙인다.
export async function getRooms(): Promise<ChatRoom[]> {
  if (USE_MOCK) return mockChat.rooms();
  const { data } = await api.get<ChatRoom[]>("/v1/chats/rooms");
  return data;
}

export async function getRoom(roomId: number): Promise<ChatRoom> {
  if (USE_MOCK) return mockChat.room(roomId);
  const { data } = await api.get<ChatRoom>(`/v1/chats/rooms/${roomId}`);
  return data;
}

/** 오래된 것부터 순서대로 */
export async function getMessages(roomId: number): Promise<ChatMessage[]> {
  if (USE_MOCK) return mockChat.messages(roomId);
  const { data } = await api.get<ChatMessage[]>(`/v1/chats/rooms/${roomId}/messages`);
  return data;
}

export async function markRead(roomId: number) {
  if (USE_MOCK) return mockChat.read(roomId);
  await api.post(`/v1/chats/rooms/${roomId}/read`);
}

export async function sendMessage(roomId: number, content: string) {
  if (USE_MOCK) return mockChat.send(roomId, content);
  await api.post(`/v1/chats/rooms/${roomId}/messages`, { content });
}

export async function deleteMessage(roomId: number, messageId: number) {
  if (USE_MOCK) return mockChat.remove(roomId, messageId);
  await api.delete(`/v1/chats/rooms/${roomId}/messages/${messageId}`);
}

export async function openDirectRoom(userId: number): Promise<number> {
  if (USE_MOCK) return mockChat.openDirect(userId);
  const { data } = await api.post<{ roomId: number }>("/v1/chats/rooms/direct", { userId });
  return data.roomId;
}
