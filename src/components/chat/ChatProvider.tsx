// src/components/chat/ChatProvider.tsx
'use client';

import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '@/src/providers/auth-provider';
// 🌟 นำเข้า QueryClient และ Hook ที่เกี่ยวกับ DM
import { useQueryClient } from '@tanstack/react-query';
import { useOpenDmRoom, type ChatMessage } from '@/hooks/use-chat-queries';

export type ActiveRoom = { id: string; partnerId: string; partnerName: string };

interface IncomingMessagePayload {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  receiverId?: string;
  content: string;
  createdAt?: string | Date;
}

interface ChatContextType {
  isChatOpen: boolean;
  activeRoom: ActiveRoom | null;
  currentUserId: string | null;
  isOpeningRoom: boolean; // 🌟 เพิ่ม Loading State ตอนสร้างห้อง
  openChatWith: (partnerId: string, partnerName: string) => Promise<boolean>;
  closeChat: () => void;
  minimizeChat: () => void;
  restoreChat: () => void;
  sendMessage: (content: string) => void;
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

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { supabase } = useAuth();

  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeRoom, setActiveRoom] = useState<ActiveRoom | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isOpeningRoom, setIsOpeningRoom] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const currentTokenRef = useRef<string | null>(null);
  const currentUserIdRef = useRef<string | null>(null);
  const activeRoomRef = useRef<ActiveRoom | null>(null);
  const isChatOpenRef = useRef(false);
  const openingRoomRef = useRef(false);

  // 🌟 ใช้งาน QueryClient และ Mutation
  const queryClient = useQueryClient();
  const { mutateAsync: openDmRoom } = useOpenDmRoom();

  const updateChatOpen = useCallback((open: boolean) => {
    isChatOpenRef.current = open;
    setIsChatOpen(open);
  }, []);

  const initSocket = useCallback((token: string, userId: string) => {
    currentUserIdRef.current = userId;
    setCurrentUserId(userId);

    if (socketRef.current && currentTokenRef.current === token) return;
    if (socketRef.current) socketRef.current.disconnect();

    currentTokenRef.current = token;

    const socket = io(process.env.NEXT_PUBLIC_CHAT_API_URL || 'http://localhost:8080', {
      auth: { token },
      transports: ['websocket'],
    });

    socketRef.current = socket;

    // กรณีเปิดห้องไว้ก่อนที่ Socket จะเชื่อมต่อเสร็จ ให้ Join ห้องทันทีเมื่อ connect
    socket.on('connect', () => {
      if (activeRoomRef.current?.id) {
        socket.emit('join_room', activeRoomRef.current.id);
      }
    });

    // 🌟 รับข้อความใหม่ผ่าน Socket แล้วยัดลง Cache ของ TanStack Query ทันที
    socket.on('new_message', (message: ChatMessage & { roomId: string }) => {
      if (!message?.id || !message?.roomId) return;

      const existing = queryClient.getQueryData<ChatMessage[]>(['chat', 'messages', message.roomId]);
      if (!existing) {
        void queryClient.invalidateQueries({ queryKey: ['chat', 'messages', message.roomId] });
        return;
      }

      queryClient.setQueryData<ChatMessage[]>(
        ['chat', 'messages', message.roomId],
        (oldData) => mergeUniqueMessage(oldData, message),
      );
    });

    // 🌟 รับ Incoming Notification ผ่าน Personal Room เมื่อมีคนทักเข้ามา
    socket.on('incoming_message', (payload: IncomingMessagePayload) => {
      const myUserId = currentUserIdRef.current;
      if (!myUserId) return;

      // ตรวจสอบความถูกต้องของ Payload และยืนยันว่าผู้รับคือ User ปัจจุบัน
      if (
        !payload?.id ||
        !payload?.roomId ||
        !payload?.senderId ||
        typeof payload.content !== 'string'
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

      const existing = queryClient.getQueryData<ChatMessage[]>(['chat', 'messages', payload.roomId]);
      if (existing) {
        queryClient.setQueryData<ChatMessage[]>(
          ['chat', 'messages', payload.roomId],
          (oldData) => mergeUniqueMessage(oldData, normalizedMessage),
        );
      } else {
        void queryClient.invalidateQueries({ queryKey: ['chat', 'messages', payload.roomId] });
      }

      const currentActive = activeRoomRef.current;

      // 1. ไม่มีหน้าต่างแชทเปิดอยู่ และไม่มี Active Room -> เปิด Floating Chat ของผู้ส่งทันที
      if (!currentActive && !isChatOpenRef.current) {
        const nextRoom: ActiveRoom = {
          id: payload.roomId,
          partnerId: payload.senderId,
          partnerName: payload.senderName || 'User',
        };
        activeRoomRef.current = nextRoom;
        setActiveRoom(nextRoom);
        updateChatOpen(true);

        if (socket.connected) {
          socket.emit('join_room', payload.roomId);
        }
        return;
      }

      // 2. เปิด DM ห้องเดียวกับผู้ส่งอยู่ -> อัปเดตในห้องเดิม และเปิดกลับหาก Minimize อยู่
      if (currentActive?.id === payload.roomId) {
        if (!isChatOpenRef.current) {
          updateChatOpen(true);
        }
        if (socket.connected) {
          socket.emit('join_room', payload.roomId);
        }
        return;
      }

      // 3. กำลังเปิดหรือมีห้องอื่นอยู่ -> ห้ามแย่งหรือเปลี่ยน Active Room อัตโนมัติ
    });
  }, [queryClient, updateChatOpen]);

  const openChatWith = useCallback(async (partnerId: string, partnerName: string): Promise<boolean> => {
    if (openingRoomRef.current) return false;

    openingRoomRef.current = true;
    setIsOpeningRoom(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user?.id || !session.access_token) {
        alert('Please log in to chat.');
        return false;
      }

      const userId = session.user.id;
      currentUserIdRef.current = userId;
      setCurrentUserId(userId);

      if (userId === partnerId) return false; // ห้ามแชทกับตัวเอง

      initSocket(session.access_token, userId);

      // ห้องเดียวกัน ไม่ต้องโหลดใหม่
      if (activeRoomRef.current?.partnerId === partnerId && activeRoomRef.current?.id) {
        updateChatOpen(true);
        if (socketRef.current?.connected) {
          socketRef.current.emit('join_room', activeRoomRef.current.id);
        }
        return true;
      }

      // หากเปลี่ยนห้อง ให้ออกจากห้องเดิมก่อน
      if (socketRef.current?.connected && activeRoomRef.current?.id) {
        socketRef.current.emit('leave_room', activeRoomRef.current.id);
      }
      activeRoomRef.current = null;
      setActiveRoom(null);

      // ผ่าน Auth แล้ว ค่อยเปิดหน้าต่างแชท
      updateChatOpen(true);

      // 🌟 ใช้ TanStack Mutation สำหรับการสร้าง/เปิดห้อง
      const room = await openDmRoom(partnerId);
      if (!room?.id) {
        throw new Error('Missing room id');
      }

      const nextRoom: ActiveRoom = { id: room.id, partnerId, partnerName };
      activeRoomRef.current = nextRoom;
      setActiveRoom(nextRoom);

      // Join Room ผ่าน Socket (ถ้ายังไม่ connected จะไป join ใน event 'connect')
      if (socketRef.current?.connected) {
        socketRef.current.emit('join_room', room.id);
      }

      return true;
    } catch (error) {
      console.error('Error opening DM', error);
      activeRoomRef.current = null;
      setActiveRoom(null);
      updateChatOpen(false);
      return false;
    } finally {
      openingRoomRef.current = false;
      setIsOpeningRoom(false);
    }
  }, [supabase, initSocket, openDmRoom, updateChatOpen]);

  const closeChat = useCallback(() => {
    updateChatOpen(false);
    const prevRoom = activeRoomRef.current;
    activeRoomRef.current = null;
    setActiveRoom(null);
    // แจ้ง Socket ให้ออกจากห้อง (Optional แต่แนะนำเพื่อลด Overhead ของเซิร์ฟเวอร์)
    if (socketRef.current && prevRoom) {
      socketRef.current.emit('leave_room', prevRoom.id);
    }
  }, [updateChatOpen]);

  const minimizeChat = useCallback(() => updateChatOpen(false), [updateChatOpen]);
  const restoreChat = useCallback(() => updateChatOpen(true), [updateChatOpen]);

  const sendMessage = useCallback((content: string) => {
    if (!content.trim() || !activeRoom || !socketRef.current) return;

    // ยิงข้อความไป Backend, Cache จะถูกอัปเดตอัตโนมัติเมื่อรับ Event 'new_message' กลับมา
    socketRef.current.emit('send_message', {
      roomId: activeRoom.id,
      content,
    });
  }, [activeRoom]);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      if (session?.access_token && session.user?.id) {
        initSocket(session.access_token, session.user.id);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (session?.access_token && session.user?.id) {
        if (['INITIAL_SESSION', 'SIGNED_IN', 'TOKEN_REFRESHED'].includes(event)) {
          initSocket(session.access_token, session.user.id);
        }
      } else if (event === 'SIGNED_OUT') {
        currentUserIdRef.current = null;
        setCurrentUserId(null);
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
  }, [supabase, initSocket, closeChat]);

  return (
    <ChatContext.Provider value={{
      isChatOpen, activeRoom, currentUserId, isOpeningRoom,
      openChatWith, closeChat, minimizeChat, restoreChat, sendMessage
    }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
}