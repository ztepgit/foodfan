// src/components/chat/ChatProvider.tsx
'use client';

import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '@/src/providers/auth-provider';
// 🌟 นำเข้า QueryClient และ Hook ที่เกี่ยวกับ DM
import { useQueryClient } from '@tanstack/react-query';
import { useOpenDmRoom, type ChatMessage } from '@/src/hooks/use-chat-queries';

export type ActiveRoom = { id: string; partnerId: string; partnerName: string };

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

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { supabase } = useAuth();

  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeRoom, setActiveRoom] = useState<ActiveRoom | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isOpeningRoom, setIsOpeningRoom] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const currentTokenRef = useRef<string | null>(null);
  const activeRoomRef = useRef<ActiveRoom | null>(null);
  const openingRoomRef = useRef(false);

  // 🌟 ใช้งาน QueryClient และ Mutation
  const queryClient = useQueryClient();
  const { mutateAsync: openDmRoom } = useOpenDmRoom();

  const initSocket = useCallback((token: string, userId: string) => {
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
    socket.on('new_message', (message: ChatMessage) => {
      // อัปเดต Cache เฉพาะห้องที่มี ID ตรงกับข้อความที่ได้รับมาเท่านั้น
      queryClient.setQueryData<ChatMessage[]>(['chat', 'messages', message.roomId], (oldData) => {
        if (!oldData) return [message];

        // ป้องกัน Duplicate Messages จาก React Strict Mode หรือเหตุผลอื่นๆ
        const isDuplicate = oldData.some((msg) => msg.id === message.id);
        if (isDuplicate) return oldData;

        return [...oldData, message];
      });
    });
  }, [queryClient]);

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
      setCurrentUserId(userId);

      if (userId === partnerId) return false; // ห้ามแชทกับตัวเอง

      initSocket(session.access_token, userId);

      // ห้องเดียวกัน ไม่ต้องโหลดใหม่
      if (activeRoomRef.current?.partnerId === partnerId && activeRoomRef.current?.id) {
        setIsChatOpen(true);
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
      setIsChatOpen(true);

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
      setIsChatOpen(false);
      return false;
    } finally {
      openingRoomRef.current = false;
      setIsOpeningRoom(false);
    }
  }, [supabase, initSocket, openDmRoom]);

  const closeChat = useCallback(() => {
    setIsChatOpen(false);
    const prevRoom = activeRoomRef.current;
    activeRoomRef.current = null;
    setActiveRoom(null);
    // แจ้ง Socket ให้ออกจากห้อง (Optional แต่แนะนำเพื่อลด Overhead ของเซิร์ฟเวอร์)
    if (socketRef.current && prevRoom) {
      socketRef.current.emit('leave_room', prevRoom.id);
    }
  }, []);

  const minimizeChat = () => setIsChatOpen(false);
  const restoreChat = () => setIsChatOpen(true);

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