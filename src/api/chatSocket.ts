import { io, type Socket } from "socket.io-client";

import { ApiError, CHAT_URL, reissueToken, toApiError } from "@/api/client";
import { useSession } from "@/stores/session";

// 채팅 서버(Nest)의 Socket.IO. 네임스페이스는 /chat, 연결할 때 auth: { token }.

export type RoomMember = { userId: number; lastReadMessageId: number | null };
export type JoinResult = {
  readOnly: boolean;
  /** 타임아웃으로 이 방에 보낼 수 없는 끝 시간. 보낼 수 있으면 null */
  timeoutUntil?: string | null;
  members: RoomMember[];
};
type Failure = { error: { code: string; message: string } };

const ERROR_TEXT: Record<string, string> = {
  NOT_ROOM_MEMBER: "이 채팅방의 참가자가 아니에요.",
  ROOM_READ_ONLY: "끝난 모임이라 메시지를 보낼 수 없어요.",
  ROOM_CLOSED: "닫힌 채팅방이에요.",
  DIRECT_BLOCKED: "차단 때문에 메시지를 보낼 수 없어요.",
  MESSAGE_EMPTY: "메시지를 입력해 주세요.",
  MESSAGE_TOO_LONG: "메시지는 1000자까지 보낼 수 있어요.",
  NOT_MESSAGE_SENDER: "내가 보낸 메시지만 지울 수 있어요.",
  USER_TIMED_OUT: "지금은 댓글과 채팅을 쓸 수 없어요.",
  UNAUTHORIZED: "다시 로그인해 주세요.",
  TOKEN_EXPIRED: "다시 로그인해 주세요.",
};

// 연결이나 일시적인 서버 문제라 다시 하면 될 수 있는 오류. 나머지는 서버가 거절한 것이라(참가자가 아님, 닫힌 방, 차단 등)
// 다시 해도 결과가 같다.
const RETRYABLE = new Set([
  "NETWORK",
  "CHAT_CONNECT",
  "CHAT_TIMEOUT",
  "SERVER",
  "INTERNAL_ERROR",
]);

export function isRetryableChatError(error: unknown) {
  return RETRYABLE.has(toApiError(error).code);
}

let socket: Socket | null = null;
let authRetries = 0;
let connectedOnce = false;
const joined = new Map<number, Promise<JoinResult>>();
const reconnectListeners = new Set<() => void>();

function createSocket(): Socket {
  const s = io(`${CHAT_URL}/chat`, {
    transports: ["websocket"],
    autoConnect: false,
    // 다시 연결할 때마다 최신 토큰을 읽는다.
    auth: (cb) => cb({ token: useSession.getState().accessToken }),
  });

  s.on("connect", () => {
    authRetries = 0;
    if (connectedOnce) {
      // 끊겼다 다시 붙으면 방에 다시 들어가고, 놓친 메시지는 화면이 REST로 채운다.
      joined.clear();
      reconnectListeners.forEach((cb) => cb());
    }
    connectedOnce = true;
  });

  s.on("connect_error", async (err: Error) => {
    const code = (err as Error & { data?: { code?: string } }).data?.code;
    if (
      (code === "TOKEN_EXPIRED" || code === "UNAUTHORIZED") &&
      authRetries < 2
    ) {
      authRetries += 1;
      try {
        await reissueToken();
        s.connect();
      } catch {
        // 재발급에 실패하면 로그아웃 처리는 client.ts가 한다.
      }
    }
  });

  // 서버가 토큰이 곧 만료된다고 알리면 새로 받고 다시 연결한다.
  s.on("auth:expired", async () => {
    try {
      await reissueToken();
      s.disconnect();
      s.connect();
    } catch {
      // 위와 같다.
    }
  });

  // 개발 중에만: 연결 상태를 터미널에서 볼 수 있게 한다.
  if (__DEV__) {
    s.on("connect", () => console.log("[chat] connected"));
    s.on("disconnect", (reason) => console.log("[chat] disconnected", reason));
    s.on("connect_error", (e: Error) =>
      console.log(
        "[chat] connect_error",
        e.message,
        (e as Error & { data?: unknown }).data,
      ),
    );
  }

  return s;
}

export async function connectChat(): Promise<Socket> {
  const s = (socket ??= createSocket());
  if (s.connected) return s;
  const { isLoggedIn, accessToken } = useSession.getState();
  // 앱을 다시 켠 직후에는 Access 토큰이 없다.
  if (isLoggedIn && !accessToken) await reissueToken();
  return new Promise<Socket>((resolve, reject) => {
    const onConnect = () => {
      clearTimeout(timer);
      resolve(s);
    };
    const timer = setTimeout(() => {
      s.off("connect", onConnect);
      reject(
        new ApiError(
          "CHAT_CONNECT",
          "채팅 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.",
        ),
      );
    }, 10000);
    s.once("connect", onConnect);
    s.connect();
  });
}

export function disconnectChat() {
  socket?.disconnect();
  socket = null;
  joined.clear();
  connectedOnce = false;
  authRetries = 0;
}

// 로그아웃하면 이전 계정으로 연결된 소켓을 끊는다.
useSession.subscribe((state, prev) => {
  if (prev.isLoggedIn && !state.isLoggedIn) disconnectChat();
});

function emitAck<T>(event: string, payload: object): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    if (!socket) {
      reject(new ApiError("CHAT_CONNECT", "채팅 서버에 연결되어 있지 않아요."));
      return;
    }
    socket
      .timeout(10000)
      .emit(event, payload, (err: Error | null, res: T | Failure) => {
        if (err) {
          reject(
            new ApiError("CHAT_TIMEOUT", "응답이 늦어요. 다시 시도해 주세요."),
          );
          return;
        }
        if (res && typeof res === "object" && "error" in res) {
          const e = (res as Failure).error;
          reject(new ApiError(e.code, ERROR_TEXT[e.code] ?? e.message));
          return;
        }
        resolve(res as T);
      });
  });
}

/** 방에 들어가서 멤버별 읽은 위치를 받는다. 같은 방은 한 번만 들어간다. */
export function joinRoom(roomId: number, force = false): Promise<JoinResult> {
  if (force) joined.delete(roomId);
  let p = joined.get(roomId);
  if (!p) {
    p = connectChat().then(() => emitAck<JoinResult>("room:join", { roomId }));
    joined.set(roomId, p);
    p.catch(() => joined.delete(roomId));
  }
  return p;
}

export function leaveRoom(roomId: number) {
  joined.delete(roomId);
  socket?.emit("room:leave", { roomId });
}

// 같은 메시지를 다시 보내도 서버가 한 번만 저장하도록 앱이 만든 UUID를 붙인다.
// 전송에 실패해 다시 보낼 때는 처음 만든 값을 그대로 넘겨야 중복 저장되지 않는다.
export function newClientMessageId() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === "x" ? r : (r % 4) + 8).toString(16);
  });
}

export async function socketSend(
  roomId: number,
  content: string,
  clientMessageId: string,
) {
  await joinRoom(roomId);
  return emitAck<unknown>("message:send", {
    roomId,
    clientMessageId,
    content,
  });
}

export async function socketRead(roomId: number, lastReadMessageId: number) {
  await joinRoom(roomId);
  return emitAck<unknown>("message:read", { roomId, lastReadMessageId });
}

export async function socketDelete(roomId: number, messageId: number) {
  await joinRoom(roomId);
  return emitAck<unknown>("message:delete", { messageId });
}

/** 서버 이벤트를 받는다. 돌려주는 함수를 부르면 해제된다. */
export function onChat<T>(
  event: string,
  handler: (payload: T) => void,
): () => void {
  const s = (socket ??= createSocket());
  const listener = handler as (...args: unknown[]) => void;
  s.on(event, listener);
  return () => {
    s.off(event, listener);
  };
}

/** 끊겼다 다시 연결됐을 때 부른다. */
export function onReconnect(cb: () => void): () => void {
  reconnectListeners.add(cb);
  return () => {
    reconnectListeners.delete(cb);
  };
}
