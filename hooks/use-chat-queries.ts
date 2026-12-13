// hooks/use-chat-queries.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useAuth } from "@/src/providers/auth-provider";

export interface MessageReactionSummary {
  emoji: string;
  count: number;
  userIds: string[];
}

export interface ChatMessage {
  id: string;
  roomId?: string;
  senderId: string | null;
  content: string;
  createdAt?: string | Date;
  reactions?: MessageReactionSummary[];
}

export interface DmRoom {
  id: string;
}

export interface ConversationItem {
  roomId: string;
  partnerId: string;
  partnerName: string;
  partnerAvatar: string | null;
  lastMessage: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
}

// Helper เพื่อดึง Token
const getAuthToken = async (supabase: SupabaseClient) => {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token;
};

const CHAT_API =
  process.env.NEXT_PUBLIC_CHAT_API_URL || "http://localhost:8080";

// 1. โหลดประวัติข้อความ (Query)
export function useChatMessages(roomId: string | undefined) {
  const { supabase } = useAuth();
  const queryClient = useQueryClient();
  const validRoomId = roomId?.trim() || undefined;

  return useQuery<ChatMessage[]>({
    queryKey: ["chat", "messages", validRoomId],
    queryFn: async () => {
      const token = await getAuthToken(supabase);
      if (!token) throw new Error("Unauthorized");

      const res = await fetch(`${CHAT_API}/chat/messages/${validRoomId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error("Failed to fetch messages");

      const data = (await res.json()) as
        | ChatMessage[]
        | { messages: ChatMessage[]; partnerLastReadAt: string | null };

      if (Array.isArray(data)) {
        return data;
      }

      queryClient.setQueryData<string | null>(
        ["chat", "partner-read", validRoomId],
        data.partnerLastReadAt ?? null,
      );

      return data.messages ?? [];
    },
    enabled: !!validRoomId,
    staleTime: 1000 * 60 * 5,
  });
}

// 1.1 อ่านค่าเวลาที่คู่สนทนาอ่านข้อความล่าสุดจาก Cache
export function usePartnerLastReadAt(roomId: string | undefined) {
  const validRoomId = roomId?.trim() || undefined;

  return useQuery<string | null>({
    queryKey: ["chat", "partner-read", validRoomId],
    queryFn: async () => null,
    enabled: false,
    initialData: null,
  });
}

// 2. เปิดหรือสร้างห้อง DM (Mutation)
export function useOpenDmRoom() {
  const { supabase } = useAuth();

  return useMutation<DmRoom, Error, string>({
    mutationFn: async (partnerId: string) => {
      const token = await getAuthToken(supabase);
      if (!token) throw new Error("Unauthorized");

      const res = await fetch(`${CHAT_API}/chat/dm/${partnerId}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const errorText = await res.text();

        console.error("Open DM API Error:", {
          status: res.status,
          statusText: res.statusText,
          partnerId,
          response: errorText,
        });

        throw new Error(`Failed to open room (${res.status}): ${errorText}`);
      }

      const data = await res.json();
      if (!data?.id || typeof data.id !== "string" || !data.id.trim()) {
        throw new Error("Invalid room response");
      }
      return data as DmRoom;
    },
  });
}

// 3. โหลดรายการบทสนทนาทั้งหมดสำหรับ Inbox (Query)
export function useConversations(enabled = true) {
  const { supabase } = useAuth();

  return useQuery<ConversationItem[]>({
    queryKey: ["chat", "conversations"],
    queryFn: async () => {
      const token = await getAuthToken(supabase);
      if (!token) throw new Error("Unauthorized");

      const res = await fetch(`${CHAT_API}/chat/conversations`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error("Failed to fetch conversations");

      return (await res.json()) as ConversationItem[];
    },
    enabled,
    staleTime: 1000 * 30,
  });
}

// 4. อัปเดตสถานะอ่านแล้วของห้อง DM (Mutation)
export function useMarkRoomAsRead() {
  const { supabase } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (roomId: string) => {
      const token = await getAuthToken(supabase);
      if (!token) throw new Error("Unauthorized");

      const res = await fetch(`${CHAT_API}/chat/rooms/${roomId}/read`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error("Failed to mark room as read");

      return res.json();
    },
    onMutate: (roomId: string) => {
      queryClient.setQueryData<ConversationItem[]>(
        ["chat", "conversations"],
        (oldData) =>
          oldData?.map((item) =>
            item.roomId === roomId ? { ...item, unreadCount: 0 } : item,
          ),
      );
    },
  });
}

// 5. ซ่อนบทสนทนาออกจาก Inbox (Mutation)
export function useHideConversation() {
  const { supabase } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (roomId: string) => {
      const token = await getAuthToken(supabase);
      if (!token) throw new Error("Unauthorized");

      const res = await fetch(`${CHAT_API}/chat/rooms/${roomId}/hide`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error("Failed to hide conversation");

      return res.json();
    },
    onMutate: async (roomId: string) => {
      await queryClient.cancelQueries({ queryKey: ["chat", "conversations"] });
      const previous = queryClient.getQueryData<ConversationItem[]>([
        "chat",
        "conversations",
      ]);

      queryClient.setQueryData<ConversationItem[]>(
        ["chat", "conversations"],
        (oldData) => oldData?.filter((item) => item.roomId !== roomId),
      );

      return { previous };
    },
    onError: (_err, _roomId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["chat", "conversations"], context.previous);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: ["chat", "conversations"],
      });
    },
  });
}