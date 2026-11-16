// src/hooks/use-chat-queries.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';


export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  content: string;
}

// Helper เพื่อดึง Token
const getAuthToken = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token;
};

const CHAT_API = process.env.NEXT_PUBLIC_CHAT_API_URL || 'http://localhost:8080';

// 1. โหลดประวัติข้อความ (Query)
export function useChatMessages(roomId: string | undefined) {
  return useQuery<ChatMessage[]>({
    queryKey: ['chat', 'messages', roomId],
    queryFn: async () => {
      const token = await getAuthToken();
      if (!token) throw new Error('Unauthorized');

      const res = await fetch(`${CHAT_API}/chat/messages/${roomId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error('Failed to fetch messages');

      return (await res.json()) as ChatMessage[];
    },
    enabled: !!roomId,
    staleTime: 1000 * 60 * 5,
  });
}

// 2. เปิดหรือสร้างห้อง DM (Mutation)
export function useOpenDmRoom() {
  return useMutation({
    mutationFn: async (partnerId: string) => {
      const token = await getAuthToken();
      if (!token) throw new Error('Unauthorized');

      const res = await fetch(`${CHAT_API}/chat/dm/${partnerId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (!res.ok) throw new Error('Failed to open room');
      return res.json(); // คาดหวัง Object { id: 'uuid-room-id', ... }
    },
  });
}