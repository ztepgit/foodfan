//src/components/chat/ChatProvider.tsx
'use client';

import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { supabase } from '@/lib/supabase';

export type ChatMessage = { id: string; content: string; senderId: string; createdAt: Date };
export type ActiveRoom = { id: string; partnerId: string; partnerName: string };

interface ChatContextType {
  status: string;
  isChatOpen: boolean;
  activeRoom: ActiveRoom | null;
  chatMessages: ChatMessage[];
  currentUserId: string | null;
  openChatWith: (partnerId: string, partnerName: string) => void;
  closeChat: () => void;
  minimizeChat: () => void;
  sendMessage: (content: string) => void;
}

export const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<string>('Checking auth...');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeRoom, setActiveRoom] = useState<ActiveRoom | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const currentTokenRef = useRef<string | null>(null);

  const getToken = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  const openChatWith = useCallback(async (partnerId: string, partnerName: string) => {
    if (currentUserId === partnerId) return;

    setIsChatOpen(true);
    if (activeRoom?.partnerId === partnerId) return;

    const token = await getToken();
    if (!token) return;

    try {
      const resRoom = await fetch(`${process.env.NEXT_PUBLIC_CHAT_API_URL || 'http://localhost:8080'}/chat/dm/${partnerId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (!resRoom.ok) throw new Error('Failed to open room');
      const room = await resRoom.json();
      
      setActiveRoom({ id: room.id, partnerId, partnerName });

      const resMsg = await fetch(`${process.env.NEXT_PUBLIC_CHAT_API_URL || 'http://localhost:8080'}/chat/messages/${room.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (resMsg.ok) {
        const msgs = await resMsg.json();
        setChatMessages(msgs);
      }

      if (socketRef.current) {
        socketRef.current.emit('join_room', room.id);
      }
    } catch (error) {
      console.error('Error opening DM', error);
    }
  }, [activeRoom, currentUserId]);

  const closeChat = () => {
    setIsChatOpen(false);
    setActiveRoom(null);
    setChatMessages([]);
  };

  const minimizeChat = () => {
    setIsChatOpen(false);
  };

  const sendMessage = useCallback((content: string) => {
    if (!content.trim() || !activeRoom || !socketRef.current) return;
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

      setStatus('Connecting to Chat Server...');
      currentTokenRef.current = token;

      const socket = io(process.env.NEXT_PUBLIC_CHAT_API_URL || 'http://localhost:8080', {
        auth: { token },
        transports: ['websocket'],
      });

      socketRef.current = socket;

      socket.on('connect', () => setStatus('✅ Connected to Chat Server'));

      socket.on('new_message', (message: ChatMessage) => {
        setActiveRoom(currentActiveRoom => {
          if (currentActiveRoom) {
            setChatMessages(prev => [...prev, message]);
          }
          return currentActiveRoom;
        });
      });

      socket.on('disconnect', () => setStatus(`❌ Disconnected`));
      socket.on('connect_error', (err: Error) => setStatus(`⚠️ Error: ${err.message}`));
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.access_token) {
        initSocket(session.access_token, session.user.id);
      } else {
        setStatus('No token found. Please log in.');
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.access_token) {
        if (['INITIAL_SESSION', 'SIGNED_IN', 'TOKEN_REFRESHED'].includes(event)) {
          initSocket(session.access_token, session.user.id);
        }
      } else if (event === 'SIGNED_OUT') {
        setStatus('Logged out.');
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
  }, []);

  return (
    <ChatContext.Provider value={{
      status, isChatOpen, activeRoom, chatMessages, currentUserId,
      openChatWith, closeChat, minimizeChat, sendMessage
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