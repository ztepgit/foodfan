// src/components/chat/ChatProvider.tsx
'use client';

import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { supabase } from '@/lib/supabase';
// 🌟 นำเข้า QueryClient และ Hook ที่เกี่ยวกับ DM
import { useQueryClient } from '@tanstack/react-query';
import { useOpenDmRoom } from '@/src/hooks/use-chat-queries';

export type ActiveRoom = { id: string; partnerId: string; partnerName: string };

interface ChatContextType {
  isChatOpen: boolean;
  activeRoom: ActiveRoom | null;
  currentUserId: string | null;
  isOpeningRoom: boolean; // 🌟 เพิ่ม Loading State ตอนสร้างห้อง
  openChatWith: (partnerId: string, partnerName: string) => void;
  closeChat: () => void;
  minimizeChat: () => void;
  restoreChat: () => void;
  sendMessage: (content: string) => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeRoom, setActiveRoom] = useState<ActiveRoom | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const currentTokenRef = useRef<string | null>(null);

  // 🌟 ใช้งาน QueryClient และ Mutation
  const queryClient = useQueryClient();
  const openDmMutation = useOpenDmRoom();

  const openChatWith = useCallback(async (partnerId: string, partnerName: string) => {
    if (currentUserId === partnerId) return; // ห้ามแชทกับตัวเอง

    setIsChatOpen(true);
    if (activeRoom?.partnerId === partnerId) return; // ห้องเดียวกัน ไม่ต้องโหลดใหม่

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      alert('Please log in to chat.');
      return;
    }

    try {
      // 🌟 ใช้ TanStack Mutation สำหรับการสร้าง/เปิดห้อง
      const room = await openDmMutation.mutateAsync(partnerId);
      
      setActiveRoom({ id: room.id, partnerId, partnerName });

      // Join Room ผ่าน Socket
      if (socketRef.current) {
        socketRef.current.emit('join_room', room.id);
      }
    } catch (error) {
      console.error('Error opening DM', error);
      // UX: ถ้าเปิดไม่ได้ (Error) หน้าต่างแชทอาจจะโชว์ Error State ในจังหวะหลัง
    }
  }, [activeRoom, currentUserId, openDmMutation]);

  const closeChat = () => {
    setIsChatOpen(false);
    setActiveRoom(null);
    // แจ้ง Socket ให้ออกจากห้อง (Optional แต่แนะนำเพื่อลด Overhead ของเซิร์ฟเวอร์)
    if (socketRef.current && activeRoom) {
      socketRef.current.emit('leave_room', activeRoom.id);
    }
  };

  const minimizeChat = () => setIsChatOpen(false);
  const restoreChat = () => setIsChatOpen(true);

  const sendMessage = useCallback((content: string) => {
    if (!content.trim() || !activeRoom || !socketRef.current) return;
    
    // ยิงข้อความไป Backend, Cache จะถูกอัปเดตอัตโนมัติเมื่อรับ Event 'new_message' กลับมา
    socketRef.current.emit('send_message', {
      roomId: activeRoom.id,
      content
    });
  }, [activeRoom]);

  useEffect(() => {
    const initSocket = (token: string, userId: string) => {
      setCurrentUserId(userId);

      if (socketRef.current && currentTokenRef.current === token) return;
      if (socketRef.current) socketRef.current.disconnect();

      currentTokenRef.current = token;

      const socket = io(process.env.NEXT_PUBLIC_CHAT_API_URL || 'http://localhost:8080', {
        auth: { token },
        transports: ['websocket'],
      });

      socketRef.current = socket;

      // 🌟 รับข้อความใหม่ผ่าน Socket แล้วยัดลง Cache ของ TanStack Query ทันที
      socket.on('new_message', (message: any) => {
        // อัปเดต Cache เฉพาะห้องที่มี ID ตรงกับข้อความที่ได้รับมาเท่านั้น
        queryClient.setQueryData(['chat', 'messages', message.roomId], (oldData: any[] | undefined) => {
          if (!oldData) return [message];
          
          // ป้องกัน Duplicate Messages จาก React Strict Mode หรือเหตุผลอื่นๆ
          const isDuplicate = oldData.some(msg => msg.id === message.id);
          if (isDuplicate) return oldData;
          
          return [...oldData, message];
        });
      });
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.access_token) {
        initSocket(session.access_token, session.user.id);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.access_token) {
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
      subscription.unsubscribe();
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        currentTokenRef.current = null;
      }
    };
  }, [queryClient]); // 🌟 ต้องใส่ queryClient เป็น Dependency ด้วย

  return (
    <ChatContext.Provider value={{
      isChatOpen, activeRoom, currentUserId, isOpeningRoom: openDmMutation.isPending,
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