// src/hooks/use-chat-queries.ts
import { useQuery, useMutation } from '@tanstack/react-query';
import type { SupabaseClient } from '@supabase/supabase-js';
import { useAuth } from '@/src/providers/auth-provider';

export interface ChatMessage {
  id: string;
  roomId?: string;
  senderId: string | null;
  content: string;
  createdAt?: string | Date;
}

export interface DmRoom {
  id: string;
}

// Helper เพื่อดึง Token
const getAuthToken = async (supabase: SupabaseClient) => {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token;
};

const CHAT_API = process.env.NEXT_PUBLIC_CHAT_API_URL || 'http://localhost:8080';

// 1. โหลดประวัติข้อความ (Query)
export function useChatMessages(roomId: string | undefined) {
  const { supabase } = useAuth();
  const validRoomId = roomId?.trim() || undefined;

  return useQuery<ChatMessage[]>({
    queryKey: ['chat', 'messages', validRoomId],
    queryFn: async () => {
      const token = await getAuthToken(supabase);
      if (!token) throw new Error('Unauthorized');

      const res = await fetch(`${CHAT_API}/chat/messages/${validRoomId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error('Failed to fetch messages');

      return (await res.json()) as ChatMessage[];
    },
    enabled: !!validRoomId,
    staleTime: 1000 * 60 * 5,
  });
}

// 2. เปิดหรือสร้างห้อง DM (Mutation)
export function useOpenDmRoom() {
  const { supabase } = useAuth();

  return useMutation<DmRoom, Error, string>({
    mutationFn: async (partnerId: string) => {
      const token = await getAuthToken(supabase);
      if (!token) throw new Error('Unauthorized');

      const res = await fetch(`${CHAT_API}/chat/dm/${partnerId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error('Failed to open room');

      const data = await res.json();
      if (!data?.id || typeof data.id !== 'string' || !data.id.trim()) {
        throw new Error('Invalid room response');
      }
      return data as DmRoom;
    },
  });
}