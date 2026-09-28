// src/hooks/use-donations-realtime.ts
"use client";

import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLeaderboardStore } from "@/src/store/donation-queue";
import { useAuth } from "@/src/providers/auth-provider";
import { getLeaderboard } from "@/src/app/actions/donations";

export function useDonationsHybrid() {
  const { supabase, user } = useAuth(); // 🌟 เก็บ user ไว้เผื่อต้องการใช้อย่างอื่น

  const setLeaderboard = useLeaderboardStore((s) => s.setLeaderboard);
  const setRecentQueue = useLeaderboardStore((s) => s.setRecentQueue);
  const addHighlight = useLeaderboardStore((s) => s.addHighlight);

  const prevIdsRef = useRef<Record<string, boolean>>({});
  const isInitialLoadRef = useRef(true);

  const { data: leaderboardData, isLoading: isLeaderboardLoading } = useQuery({
    queryKey: ["leaderboard"],
    queryFn: async () => {
      const data = await getLeaderboard();
      return data;
    },
    refetchInterval: 5000,
    staleTime: 4000,
    refetchOnWindowFocus: true,
  });

  const { data: recentData, isLoading: isRecentLoading } = useQuery({
    queryKey: ["recent-donations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payments")
        .select(`
          id,
          amount,
          created_at,
          verified_at,
          user_id,
          users (
            name,
            avatar_url,
            emoji
          )
        `)
        .eq("status", "verified")
        .order("verified_at", { ascending: false })
        .limit(30);

      if (error) throw error;
      return data;
    },
    refetchInterval: 5000,
    staleTime: 4000,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (leaderboardData) {
      setLeaderboard(leaderboardData as any);
    }
  }, [leaderboardData, setLeaderboard]);

  useEffect(() => {
    if (!recentData) return;

    const normalizedRecent = recentData.map((d: any) => ({
      id: d.id,
      userId: d.user_id,
      name: d.users?.name || "ผู้สนับสนุนใจดี",
      avatarUrl: d.users?.avatar_url || null,
      emoji: d.users?.emoji || null,
      amount: Number(d.amount) || 0,
      createdAt: d.verified_at || d.created_at,
    }));

    const currentIds: Record<string, boolean> = {};

    normalizedRecent.forEach((d: any) => {
      currentIds[d.id] = true;
    });

    if (isInitialLoadRef.current) {
      // ครั้งแรก ให้ donation ล่าสุดเป็น highlight
      if (normalizedRecent[0]) {
        addHighlight(normalizedRecent[0].id);
      }
    } else {
      // รอบต่อไป ให้ donation ใหม่ทุกคนเป็น highlight
      normalizedRecent.forEach((d: any) => {
        if (!prevIdsRef.current[d.id]) {
          addHighlight(d.id);
        }
      });
    }

    prevIdsRef.current = currentIds;
    isInitialLoadRef.current = false;

    setRecentQueue(normalizedRecent);
  }, [recentData, setRecentQueue, addHighlight]); // 🌟 นำ user?.id ออกจาก Dependency Array

  return { isLoading: isLeaderboardLoading || isRecentLoading };
}