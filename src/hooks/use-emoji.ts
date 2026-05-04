"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchEmojiStats, updateUserEmoji } from "@/src/app/actions/donations";
import { useToast } from "@/hooks/use-toast";

export function useEmojiSystem() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: stats, isLoading } = useQuery({
    queryKey: ["user-emoji-stats"],
    queryFn: () => fetchEmojiStats(),
    staleTime: 1000 * 60 * 5, // Cache 5 นาที
  });

  const mutation = useMutation({
    mutationFn: (emoji: string | null) => updateUserEmoji(emoji),
    onMutate: async (newEmoji) => {
      // Optimistic Update ทันใจวัยรุ่น
      await queryClient.cancelQueries({ queryKey: ["user-emoji-stats"] });
      const previousStats = queryClient.getQueryData(["user-emoji-stats"]);
      
      queryClient.setQueryData(["user-emoji-stats"], (old: any) => ({
        ...old,
        currentEmoji: newEmoji,
      }));

      return { previousStats };
    },
    onError: (err, newEmoji, context) => {
      queryClient.setQueryData(["user-emoji-stats"], context?.previousStats);
      toast({ title: "ข้อผิดพลาด", description: err.message, variant: "destructive" });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["user-emoji-stats"] });
    },
  });

  return { stats, isLoading, updateEmoji: mutation.mutate, isUpdating: mutation.isPending };
}