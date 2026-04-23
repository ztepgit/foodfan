// src/hooks/use-donations-realtime.ts
"use client";

import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLeaderboardStore } from "@/src/store/donation-queue";
import { useAuth } from "@/src/providers/auth-provider";
import { groupDonators } from "@/src/lib/group-donators";

export function useDonationsRealtime() {
  const { supabase, user } = useAuth();
  const queryClient = useQueryClient();
  
  const setLeaderboard = useLeaderboardStore((s) => s.setLeaderboard);
  const setRecentQueue = useLeaderboardStore((s) => s.setRecentQueue);
  const addToRecentQueue = useLeaderboardStore((s) => s.addToRecentQueue);

  // 🌟 1. MASTER FETCH: ดึง Data ดิบล่าสุด 1000 รายการ แล้ว Aggregate
  const { isLoading } = useQuery({
    queryKey: ["donation-leaderboard"],
    queryFn: async () => {
      // ดึงดิบสำหรับ Leaderboard
      const { data: rawLeaderboard, error: lbError } = await supabase
        .from("donators")
        .select("id, amount, created_at, user_id, name, avatar_url")
        .order("created_at", { ascending: false })
        .limit(1000); 

      if (lbError) throw lbError;

      // SERVER-LIKE AGGREGATION -> โยนเข้า Store
      const aggregated = groupDonators(rawLeaderboard || []);
      setLeaderboard(aggregated);

      // ดึงเฉพาะของใหม่ 30 อันเพื่อทำคิว Marquee
      const recent = (rawLeaderboard || []).slice(0, 30).map((d) => ({
         id: d.id,
         userId: d.user_id,
         name: d.name || "ผู้สนับสนุนใจดี",
         avatarUrl: d.avatar_url,
         amount: Number(d.amount),
         createdAt: d.created_at,
         isSelf: false, // Initial fetch no highlight
      }));
      setRecentQueue(recent);

      return true;
    },
    staleTime: Infinity, // ไม่ดึงเองจนกว่าจะมี Realtime Trigger
  });

  // 🌟 2. REALTIME INVALIDATION
  useEffect(() => {
    const channel = supabase
      .channel("public:donators")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "donators" },
        (payload) => {
          const row = payload.new as any;
          
          // 1. Invalidate Query เพื่อดึงข้อมูลมาจัดอันดับ Leaderboard ใหม่ทั้งหมดทันที (Single Source of Truth)
          queryClient.invalidateQueries({ queryKey: ["donation-leaderboard"] });

          // 2. เติมของลงคิว Marquee แบบมี Highlight ถ้าเป็นตัวเอง
          const newItem = {
            id: row.id,
            userId: row.user_id,
            name: row.name || "ผู้สนับสนุนใจดี",
            avatarUrl: row.avatar_url,
            amount: Number(row.amount),
            createdAt: row.created_at || new Date().toISOString(),
            isSelf: row.user_id === user?.id,
          };
          addToRecentQueue(newItem);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, queryClient, addToRecentQueue, user?.id]);

  return { isLoading };
}