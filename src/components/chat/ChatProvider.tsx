// src/components/chat/ChatProvider.tsx
"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { useRouter } from "next/navigation";
import { io, Socket } from "socket.io-client";
import { useAuth } from "@/src/providers/auth-provider";
import { useQueryClient } from "@tanstack/react-query";
import {
  useOpenDmRoom,
  useMarkRoomAsRead,
  type ChatMessage,
  type ConversationItem,
  type MessageReactionSummary,
} from "@/hooks/use-chat-queries";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Button } from "@/src/components/ui/button";
import { LogIn, MessageSquare } from "lucide-react";

export type ActiveRoom = {
  id: string;
  partnerId: string;
  partnerName: string;
  partnerAvatar: string | null;
};

interface IncomingMessagePayload {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  receiverId?: string;
  content: string;
  createdAt?: string | Date;
}

interface LoginPromptPartner {
  name: string;
  avatar: string | null;
}

interface ReactionAckResponse {
  success?: boolean;
  reactions?: MessageReactionSummary[];
  error?: string;
}

interface ChatContextType {
  isChatOpen: boolean;
  activeRoom: ActiveRoom | null;
  currentUserId: string | null;
  isOpeningRoom: boolean;
  openChatWith: (
    partnerId: string,
    partnerName: string,
    partnerAvatar?: string | null,
  ) => Promise<boolean>;
  closeChat: () => void;
  minimizeChat: () => void;
  restoreChat: () => void;
  sendMessage: (content: string) => void;
  addReaction: (messageId: string, emoji: string) => void;
  removeReaction: (messageId: string, emoji: string) => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

function mergeUniqueMessage(
  oldData: ChatMessage[] | undefined,
  incoming: ChatMessage,
): ChatMessage[] | undefined {
  // หาก Cache ยังไม่มีข้อมูล (undefined) ให้ปล่อยให้ useChatMessages โหลดจาก REST API
  // เพื่อไม่ให้เขียนทับจนประวัติข้อความเก่าหายไป
  if (!oldData) return undefined;

  const isDuplicate = oldData.some((msg) => msg.id === incoming.id);
  if (isDuplicate) return oldData;

  const next = [...oldData, incoming];
  if (incoming.createdAt) {
    next.sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeA - timeB;
    });
  }
  return next;
}

function applyOptimisticReaction(
  existing: MessageReactionSummary[] | undefined,
  userId: string,
  emoji: string,
  mode: "add" | "remove",
): MessageReactionSummary[] {
  const current = existing ?? [];

  if (mode === "remove") {
    return current
      .map((item) => {
        if (item.emoji !== emoji) return item;
        const filteredUsers = item.userIds.filter((id) => id !== userId);
        return {
          ...item,
          userIds: filteredUsers,
          count: filteredUsers.length,
        };
      })
      .filter((item) => item.count > 0);
  }

  const targetIdx = current.findIndex((item) => item.emoji === emoji);
  if (targetIdx >= 0) {
    const target = current[targetIdx];
    if (target.userIds.includes(userId)) return current;
    const nextUsers = [...target.userIds, userId];
    const nextList = [...current];
    nextList[targetIdx] = {
      ...target,
      userIds: nextUsers,
      count: nextUsers.length,
    };
    return nextList;
  }

  return [
    ...current,
    {
      emoji,
      count: 1,
      userIds: [userId],
    },
  ];
}

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { supabase } = useAuth();
  const router = useRouter();

  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeRoom, setActiveRoom] = useState<ActiveRoom | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isOpeningRoom, setIsOpeningRoom] = useState(false);
  const [loginPromptPartner, setLoginPromptPartner] =
    useState<LoginPromptPartner | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const currentTokenRef = useRef<string | null>(null);
  const currentUserIdRef = useRef<string | null>(null);
  const activeRoomRef = useRef<ActiveRoom | null>(null);
  const isChatOpenRef = useRef(false);
  const openingRoomRef = useRef(false);
  const processedInboxMsgIdsRef = useRef<Set<string>>(new Set());

  const queryClient = useQueryClient();
  const { mutateAsync: openDmRoom } = useOpenDmRoom();
  const { mutate: markRoomAsReadMutate } = useMarkRoomAsRead();

  const updateChatOpen = useCallback((open: boolean) => {
    isChatOpenRef.current = open;
    setIsChatOpen(open);
  }, []);

  const syncMarkRoomRead = useCallback(
    (roomId: string) => {
      queryClient.setQueryData<ConversationItem[]>(
        ["chat", "conversations"],
        (oldData) =>
          oldData?.map((item) =>
            item.roomId === roomId ? { ...item, unreadCount: 0 } : item,
          ),
      );
      markRoomAsReadMutate(roomId);
    },
    [queryClient, markRoomAsReadMutate],
  );

  const syncConversationCache = useCallback(
    (params: {
      messageId: string;
      roomId: string;
      senderId: string | null;
      senderName?: string;
      content: string;
      createdAt?: string | Date;
      isIncomingEvent: boolean;
    }) => {
      const {
        messageId,
        roomId,
        senderId,
        senderName,
        content,
        createdAt,
        isIncomingEvent,
      } = params;

      // ป้องกันการอัปเดต Inbox ซ้ำเมื่อได้รับทั้ง new_message และ incoming_message สำหรับ Message ID เดียวกัน
      if (processedInboxMsgIdsRef.current.has(messageId)) {
        return;
      }
      processedInboxMsgIdsRef.current.add(messageId);
      if (processedInboxMsgIdsRef.current.size > 500) {
        const firstKey = processedInboxMsgIdsRef.current.values().next().value;
        if (firstKey) processedInboxMsgIdsRef.current.delete(firstKey);
      }

      const myUserId = currentUserIdRef.current;
      const isFromMe = Boolean(myUserId && senderId === myUserId);
      const isRoomActivelyViewed =
        isChatOpenRef.current && activeRoomRef.current?.id === roomId;
      const timestampIso = createdAt
        ? new Date(createdAt).toISOString()
        : new Date().toISOString();

      let roomFoundInCache = false;

      queryClient.setQueryData<ConversationItem[]>(
        ["chat", "conversations"],
        (oldData) => {
          if (!oldData) return oldData;

          const idx = oldData.findIndex((item) => item.roomId === roomId);
          if (idx === -1) {
            // กรณีคู่สนทนาใหม่ทักเข้ามาครั้งแรกและมีข้อมูล senderName จาก incoming_message
            if (isIncomingEvent && senderId && !isFromMe) {
              roomFoundInCache = true;
              const newItem: ConversationItem = {
                roomId,
                partnerId: senderId,
                partnerName: senderName || "User",
                partnerAvatar: null,
                lastMessage: content,
                lastMessageAt: timestampIso,
                unreadCount: isRoomActivelyViewed ? 0 : 1,
              };
              return [newItem, ...oldData];
            }
            return oldData;
          }

          roomFoundInCache = true;
          const existingItem = oldData[idx];
          const nextUnread =
            isFromMe || isRoomActivelyViewed
              ? 0
              : (existingItem.unreadCount || 0) + 1;

          const updatedItem: ConversationItem = {
            ...existingItem,
            partnerName: senderName || existingItem.partnerName,
            lastMessage: content,
            lastMessageAt: timestampIso,
            unreadCount: nextUnread,
          };

          const remaining = oldData.filter((_, i) => i !== idx);
          return [updatedItem, ...remaining];
        },
      );

      // หากกำลังเปิดอ่านห้องนี้อยู่และมีข้อความจากอีกฝ่ายเข้า ให้ยิง Mark Read ทันที
      if (!isFromMe && isRoomActivelyViewed) {
        markRoomAsReadMutate(roomId);
      }

      // หากยังไม่เคยโหลด Cache ของ Inbox หรือเป็นห้องใหม่ ให้ดึงข้อมูลล่าสุดจาก Backend
      if (!roomFoundInCache || isIncomingEvent) {
        void queryClient.invalidateQueries({
          queryKey: ["chat", "conversations"],
        });
      }
    },
    [queryClient, markRoomAsReadMutate],
  );

  const initSocket = useCallback(
    (token: string, userId: string) => {
      currentUserIdRef.current = userId;
      setCurrentUserId(userId);

      if (socketRef.current && currentTokenRef.current === token) return;
      if (socketRef.current) socketRef.current.disconnect();

      currentTokenRef.current = token;

      const socket = io(
        process.env.NEXT_PUBLIC_CHAT_API_URL || "http://localhost:8080",
        {
          auth: { token },
          transports: ["websocket"],
        },
      );

      socketRef.current = socket;

      // กรณีเปิดห้องไว้ก่อนที่ Socket จะเชื่อมต่อเสร็จ ให้ Join ห้องทันทีเมื่อ connect
      socket.on("connect", () => {
        if (activeRoomRef.current?.id) {
          socket.emit("join_room", activeRoomRef.current.id);
        }
      });

      // รับข้อความใหม่ผ่าน Socket แล้วยัดลง Cache ของ TanStack Query ทันที
      socket.on("new_message", (message: ChatMessage & { roomId: string }) => {
        if (!message?.id || !message?.roomId) return;

        const existing = queryClient.getQueryData<ChatMessage[]>([
          "chat",
          "messages",
          message.roomId,
        ]);
        if (!existing) {
          void queryClient.invalidateQueries({
            queryKey: ["chat", "messages", message.roomId],
          });
        } else {
          queryClient.setQueryData<ChatMessage[]>(
            ["chat", "messages", message.roomId],
            (oldData) => mergeUniqueMessage(oldData, message),
          );
        }

        syncConversationCache({
          messageId: message.id,
          roomId: message.roomId,
          senderId: message.senderId,
          content: message.content,
          createdAt: message.createdAt,
          isIncomingEvent: false,
        });
      });

      // รับอัปเดต Emoji Reactions แบบ Real-time จากเซิร์ฟเวอร์
      socket.on(
        "reaction:updated",
        (payload: {
          roomId: string;
          messageId: string;
          reactions: MessageReactionSummary[];
        }) => {
          if (
            !payload?.roomId ||
            !payload?.messageId ||
            !Array.isArray(payload.reactions)
          ) {
            return;
          }

          queryClient.setQueryData<ChatMessage[]>(
            ["chat", "messages", payload.roomId],
            (oldData) =>
              oldData?.map((msg) =>
                msg.id === payload.messageId
                  ? { ...msg, reactions: payload.reactions }
                  : msg,
              ),
          );
        },
      );

      // รับ Incoming Notification ผ่าน Personal Room เมื่อมีคนทักเข้ามา
      socket.on("incoming_message", (payload: IncomingMessagePayload) => {
        const myUserId = currentUserIdRef.current;
        if (!myUserId) return;

        if (
          !payload?.id ||
          !payload?.roomId ||
          !payload?.senderId ||
          typeof payload.content !== "string"
        ) {
          return;
        }
        if (payload.receiverId && payload.receiverId !== myUserId) return;
        if (payload.senderId === myUserId) return;

        const normalizedMessage: ChatMessage = {
          id: payload.id,
          roomId: payload.roomId,
          senderId: payload.senderId,
          content: payload.content,
          createdAt: payload.createdAt,
        };

        const existing = queryClient.getQueryData<ChatMessage[]>([
          "chat",
          "messages",
          payload.roomId,
        ]);
        if (existing) {
          queryClient.setQueryData<ChatMessage[]>(
            ["chat", "messages", payload.roomId],
            (oldData) => mergeUniqueMessage(oldData, normalizedMessage),
          );
        } else {
          void queryClient.invalidateQueries({
            queryKey: ["chat", "messages", payload.roomId],
          });
        }

        const currentActive = activeRoomRef.current;

        // 1. ไม่มีหน้าต่างแชทเปิดอยู่ และไม่มี Active Room -> เปิด Floating Chat ของผู้ส่งทันที
        if (!currentActive && !isChatOpenRef.current) {
          const nextRoom: ActiveRoom = {
            id: payload.roomId,
            partnerId: payload.senderId,
            partnerName: payload.senderName || "User",
            partnerAvatar: null,
          };
          activeRoomRef.current = nextRoom;
          setActiveRoom(nextRoom);
          updateChatOpen(true);

          if (socket.connected) {
            socket.emit("join_room", payload.roomId);
          }

          syncConversationCache({
            messageId: payload.id,
            roomId: payload.roomId,
            senderId: payload.senderId,
            senderName: payload.senderName,
            content: payload.content,
            createdAt: payload.createdAt,
            isIncomingEvent: true,
          });
          return;
        }

        // 2. เปิด DM ห้องเดียวกับผู้ส่งอยู่ -> อัปเดตในห้องเดิม และเปิดกลับหาก Minimize อยู่
        if (currentActive?.id === payload.roomId) {
          if (!isChatOpenRef.current) {
            updateChatOpen(true);
          }
          if (socket.connected) {
            socket.emit("join_room", payload.roomId);
          }

          syncConversationCache({
            messageId: payload.id,
            roomId: payload.roomId,
            senderId: payload.senderId,
            senderName: payload.senderName,
            content: payload.content,
            createdAt: payload.createdAt,
            isIncomingEvent: true,
          });
          return;
        }

        // 3. กำลังเปิดหรือมีห้องอื่นอยู่ -> ห้ามแย่งหรือเปลี่ยน Active Room อัตโนมัติ แต่ต้องอัปเดต Inbox & Unread
        syncConversationCache({
          messageId: payload.id,
          roomId: payload.roomId,
          senderId: payload.senderId,
          senderName: payload.senderName,
          content: payload.content,
          createdAt: payload.createdAt,
          isIncomingEvent: true,
        });
      });

      // รับแจ้งเตือนเมื่อคู่สนทนาเปิดอ่านข้อความในห้อง DM
      socket.on(
        "room_read",
        (payload: { roomId: string; readerId: string; lastReadAt: string }) => {
          const myUserId = currentUserIdRef.current;
          if (!myUserId) return;
          if (!payload?.roomId || !payload?.readerId || !payload?.lastReadAt)
            return;
          if (payload.readerId === myUserId) return;

          queryClient.setQueryData<string | null>(
            ["chat", "partner-read", payload.roomId],
            (prev) => {
              if (!prev) return payload.lastReadAt;
              const prevTime = new Date(prev).getTime();
              const nextTime = new Date(payload.lastReadAt).getTime();
              return nextTime > prevTime ? payload.lastReadAt : prev;
            },
          );
        },
      );
    },
    [queryClient, updateChatOpen, syncConversationCache],
  );

  const openChatWith = useCallback(
    async (
      partnerId: string,
      partnerName: string,
      partnerAvatar: string | null = null,
    ): Promise<boolean> => {
      if (openingRoomRef.current) return false;

      openingRoomRef.current = true;
      setIsOpeningRoom(true);

      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.user?.id || !session.access_token) {
          setLoginPromptPartner({
            name: partnerName?.trim() || "เพื่อนสมาชิก",
            avatar: partnerAvatar ?? null,
          });
          return false;
        }

        const userId = session.user.id;
        currentUserIdRef.current = userId;
        setCurrentUserId(userId);

        if (userId === partnerId) return false; // ห้ามแชทกับตัวเอง

        initSocket(session.access_token, userId);

        // ห้องเดียวกัน ไม่ต้องโหลดใหม่
        if (
          activeRoomRef.current?.partnerId === partnerId &&
          activeRoomRef.current?.id
        ) {
          const currentRoomId = activeRoomRef.current.id;
          const resolvedAvatar =
            partnerAvatar ?? activeRoomRef.current.partnerAvatar ?? null;
          if (
            activeRoomRef.current.partnerAvatar !== resolvedAvatar ||
            activeRoomRef.current.partnerName !== partnerName
          ) {
            const updatedRoom: ActiveRoom = {
              ...activeRoomRef.current,
              partnerName,
              partnerAvatar: resolvedAvatar,
            };
            activeRoomRef.current = updatedRoom;
            setActiveRoom(updatedRoom);
          }
          updateChatOpen(true);
          if (socketRef.current?.connected) {
            socketRef.current.emit("join_room", currentRoomId);
          }
          syncMarkRoomRead(currentRoomId);
          return true;
        }

        // หากเปลี่ยนห้อง ให้ออกจากห้องเดิมก่อน
        if (socketRef.current?.connected && activeRoomRef.current?.id) {
          socketRef.current.emit("leave_room", activeRoomRef.current.id);
        }
        activeRoomRef.current = null;
        setActiveRoom(null);

        // ผ่าน Auth แล้ว ค่อยเปิดหน้าต่างแชท
        updateChatOpen(true);

        const room = await openDmRoom(partnerId);
        if (!room?.id) {
          throw new Error("Missing room id");
        }

        const nextRoom: ActiveRoom = {
          id: room.id,
          partnerId,
          partnerName,
          partnerAvatar: partnerAvatar ?? null,
        };
        activeRoomRef.current = nextRoom;
        setActiveRoom(nextRoom);

        if (socketRef.current?.connected) {
          socketRef.current.emit("join_room", room.id);
        }

        syncMarkRoomRead(room.id);
        void queryClient.invalidateQueries({
          queryKey: ["chat", "conversations"],
        });

        return true;
      } catch (error) {
        console.error("Error opening DM", error);
        activeRoomRef.current = null;
        setActiveRoom(null);
        updateChatOpen(false);
        return false;
      } finally {
        openingRoomRef.current = false;
        setIsOpeningRoom(false);
      }
    },
    [
      supabase,
      initSocket,
      openDmRoom,
      updateChatOpen,
      syncMarkRoomRead,
      queryClient,
    ],
  );

  const closeChat = useCallback(() => {
    updateChatOpen(false);
    const prevRoom = activeRoomRef.current;
    activeRoomRef.current = null;
    setActiveRoom(null);
    if (socketRef.current && prevRoom) {
      socketRef.current.emit("leave_room", prevRoom.id);
    }
  }, [updateChatOpen]);

  const minimizeChat = useCallback(
    () => updateChatOpen(false),
    [updateChatOpen],
  );

  const restoreChat = useCallback(() => {
    updateChatOpen(true);
    if (activeRoomRef.current?.id) {
      syncMarkRoomRead(activeRoomRef.current.id);
    }
  }, [updateChatOpen, syncMarkRoomRead]);

  const sendMessage = useCallback(
    (content: string) => {
      if (!content.trim() || !activeRoom || !socketRef.current) return;

      socketRef.current.emit("send_message", {
        roomId: activeRoom.id,
        content,
      });
    },
    [activeRoom],
  );

  const addReaction = useCallback(
    (messageId: string, emoji: string) => {
      const roomId = activeRoomRef.current?.id;
      const myUserId = currentUserIdRef.current;
      const cleanEmoji = emoji.trim();
      if (!roomId || !myUserId || !messageId || !cleanEmoji || !socketRef.current)
        return;

      queryClient.setQueryData<ChatMessage[]>(
        ["chat", "messages", roomId],
        (oldData) =>
          oldData?.map((msg) =>
            msg.id === messageId
              ? {
                  ...msg,
                  reactions: applyOptimisticReaction(
                    msg.reactions,
                    myUserId,
                    cleanEmoji,
                    "add",
                  ),
                }
              : msg,
          ),
      );

      socketRef.current.emit(
        "reaction:add",
        {
          roomId,
          messageId,
          emoji: cleanEmoji,
        },
        (ack?: ReactionAckResponse) => {
          if (ack?.reactions) {
            queryClient.setQueryData<ChatMessage[]>(
              ["chat", "messages", roomId],
              (oldData) =>
                oldData?.map((msg) =>
                  msg.id === messageId
                    ? { ...msg, reactions: ack.reactions }
                    : msg,
                ),
            );
          } else if (ack?.error) {
            void queryClient.invalidateQueries({
              queryKey: ["chat", "messages", roomId],
            });
          }
        },
      );
    },
    [queryClient],
  );

  const removeReaction = useCallback(
    (messageId: string, emoji: string) => {
      const roomId = activeRoomRef.current?.id;
      const myUserId = currentUserIdRef.current;
      const cleanEmoji = emoji.trim();
      if (!roomId || !myUserId || !messageId || !cleanEmoji || !socketRef.current)
        return;

      queryClient.setQueryData<ChatMessage[]>(
        ["chat", "messages", roomId],
        (oldData) =>
          oldData?.map((msg) =>
            msg.id === messageId
              ? {
                  ...msg,
                  reactions: applyOptimisticReaction(
                    msg.reactions,
                    myUserId,
                    cleanEmoji,
                    "remove",
                  ),
                }
              : msg,
          ),
      );

      socketRef.current.emit(
        "reaction:remove",
        {
          roomId,
          messageId,
          emoji: cleanEmoji,
        },
        (ack?: ReactionAckResponse) => {
          if (ack?.reactions) {
            queryClient.setQueryData<ChatMessage[]>(
              ["chat", "messages", roomId],
              (oldData) =>
                oldData?.map((msg) =>
                  msg.id === messageId
                    ? { ...msg, reactions: ack.reactions }
                    : msg,
                ),
            );
          } else if (ack?.error) {
            void queryClient.invalidateQueries({
              queryKey: ["chat", "messages", roomId],
            });
          }
        },
      );
    },
    [queryClient],
  );

  const handleGoToLogin = () => {
    setLoginPromptPartner(null);
    const currentPath =
      typeof window !== "undefined"
        ? `${window.location.pathname}${window.location.search}`
        : "/";
    const loginUrl =
      currentPath && currentPath !== "/" && !currentPath.startsWith("/login")
        ? `/login?next=${encodeURIComponent(currentPath)}`
        : "/login";
    router.push(loginUrl);
  };

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      if (session?.access_token && session.user?.id) {
        initSocket(session.access_token, session.user.id);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (session?.access_token && session.user?.id) {
        setLoginPromptPartner(null);
        if (
          ["INITIAL_SESSION", "SIGNED_IN", "TOKEN_REFRESHED"].includes(event)
        ) {
          initSocket(session.access_token, session.user.id);
        }
      } else if (event === "SIGNED_OUT") {
        currentUserIdRef.current = null;
        setCurrentUserId(null);
        processedInboxMsgIdsRef.current.clear();
        queryClient.removeQueries({ queryKey: ["chat", "conversations"] });
        closeChat();
        if (socketRef.current) {
          socketRef.current.disconnect();
          socketRef.current = null;
          currentTokenRef.current = null;
        }
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        currentTokenRef.current = null;
      }
    };
  }, [supabase, initSocket, closeChat, queryClient]);

  return (
    <ChatContext.Provider
      value={{
        isChatOpen,
        activeRoom,
        currentUserId,
        isOpeningRoom,
        openChatWith,
        closeChat,
        minimizeChat,
        restoreChat,
        sendMessage,
        addReaction,
        removeReaction,
      }}
    >
      {children}

      {/* Pop-up แจ้งเตือนให้เข้าสู่ระบบก่อนเริ่มแชท */}
      <Dialog
        open={Boolean(loginPromptPartner)}
        onOpenChange={(open) => {
          if (!open) setLoginPromptPartner(null);
        }}
      >
        <DialogContent className="sm:max-w-md rounded-2xl p-0 overflow-hidden border-border/60 shadow-2xl">
          <div className="h-1.5 w-full bg-gradient-to-r from-orange-400 via-primary to-amber-500" />

          <div className="p-6 text-center">
            <DialogHeader className="flex flex-col items-center space-y-3">
              <div className="relative mx-auto">
                {loginPromptPartner?.avatar ? (
                  <div className="h-16 w-16 rounded-full overflow-hidden border-2 border-primary/30 shadow-md bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={loginPromptPartner.avatar}
                      alt={loginPromptPartner.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400 shadow-inner">
                    <MessageSquare className="h-8 w-8" />
                  </div>
                )}
              </div>

              <DialogTitle className="text-xl font-bold text-foreground">
                เข้าสู่ระบบเพื่อเริ่มแชท
              </DialogTitle>

              <DialogDescription className="text-sm text-muted-foreground max-w-xs mx-auto leading-relaxed">
                กรุณาเข้าสู่ระบบบัญชีของคุณก่อนส่งข้อความพูดคุยกับ{" "}
                <span className="font-semibold text-foreground">
                  {loginPromptPartner?.name || "เพื่อนสมาชิก"}
                </span>
              </DialogDescription>
            </DialogHeader>

            <div className="mt-6 flex flex-col-reverse sm:flex-row gap-2.5 justify-center">
              <Button
                type="button"
                variant="outline"
                onClick={() => setLoginPromptPartner(null)}
                className="w-full sm:flex-1 h-11 rounded-xl font-medium"
              >
                ไว้ทีหลัง
              </Button>
              <Button
                type="button"
                onClick={handleGoToLogin}
                className="w-full sm:flex-1 h-11 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold shadow-md gap-2"
              >
                <LogIn className="h-4 w-4" />
                เข้าสู่ระบบ
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error("useChat must be used within a ChatProvider");
  }
  return context;
}