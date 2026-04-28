// src/hooks/use-donations-realtime.ts
"use client";

import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLeaderboardStore } from "@/src/store/donation-queue";
import { useAuth } from "@/src/providers/auth-provider";
import { groupDonators } from "@/src/lib/group-donators";

export function useDonationsHybrid() {
  const { supabase, user } = useAuth();
  
  const setLeaderboard = useLeaderboardStore((s) => s.setLeaderboard);
  const setRecentQueue = useLeaderboardStore((s) => s.setRecentQueue);
  const addHighlight = useLeaderboardStore((s) => s.addHighlight);

  // 🌟 ใช้ Object แทน Set ในการทำ Highlight Data
  const prevIdsRef = useRef<Record<string, boolean>>({});
  const isInitialLoadRef = useRef(true);

  const { data: rawLeaderboard, isLoading } = useQuery({
    queryKey: ["donation-leaderboard"],
    queryFn: async () => {
      // 🌟 ดึงข้อมูลและ JOIN เข้าตาราง users เพื่อบังคับใช้ Profile Avatar ล่าสุด
      const { data, error } = await supabase
        .from("donators")
        .select(`
          id,
          amount,
          created_at,
          user_id,
          name,
          avatar_url,
          users (
            avatar_url
          )
        `)
        .order("created_at", { ascending: false })
        .limit(100); 

      if (error) throw error;
      return data;
    },
    // 🔥 Polling ทุก 5 วินาที (ประหยัดค่า Quota Realtime Connections อย่างชาญฉลาด)
    refetchInterval: 5000, 
    staleTime: 4000,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (!rawLeaderboard) return;

    // 1. ตกแต่งข้อมูลให้สมบูรณ์
    const normalizedData = rawLeaderboard.map((d: any) => ({
      id: d.id,
      userId: d.user_id,
      name: d.name || "ผู้สนับสนุนใจดี",
      avatarUrl: d.users?.avatar_url || d.avatar_url || null,
      amount: Number(d.amount) || 0,
      createdAt: d.created_at,
    }));

    // 2. จัดเรียงข้อมูลลง Store (เอาไปผ่านฟังก์ชัน Grouping ก่อนเพื่อรวมยอด)
    setLeaderboard(groupDonators(normalizedData));
    
    // 3. ตรวจจับข้อมูลเข้าใหม่ (Highlight Logic) ด้วย Object 
    const currentIds: Record<string, boolean> = {};
    normalizedData.forEach((d) => {
      currentIds[d.id] = true;
    });

    // ถ้าไม่ใช่การโหลดครั้งแรก และมียอดบริจาคใหม่ที่เป็นของ User ตัวเอง ให้ทำ Highlight
    if (!isInitialLoadRef.current) {
      normalizedData.forEach((d) => {
        if (!prevIdsRef.current[d.id] && d.userId === user?.id) {
          addHighlight(d.id);
        }
      });
    }

    prevIdsRef.current = currentIds;
    isInitialLoadRef.current = false;

    setRecentQueue(normalizedData);
  }, [rawLeaderboard, setLeaderboard, setRecentQueue, addHighlight, user?.id]);

  return { isLoading };
}