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

  // ใช้ Ref เพื่อจำ ID เดิม เอาไว้เปรียบเทียบว่ามีคนบริจาคเพิ่มใหม่เข้ามาไหม
  const prevIdsRef = useRef<Set<string>>(new Set());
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
        .limit(100); // เอาแค่ 100 รายการล่าสุดก็พอสำหรับการโชว์สถิติ

      if (error) throw error;
      return data;
    },
    refetchInterval: 5000, // 🔥 Polling ทุก 5 วินาที (ราคาถูกกว่า Websocket มาก)
    staleTime: 4000,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (!rawLeaderboard) return;

    // 1. ตกแต่งข้อมูลให้สมบูรณ์ (ดึงรูปจากตาราง users เป็นอันดับแรกเสมอ)
    const normalizedData = rawLeaderboard.map((d: any) => ({
      id: d.id,
      userId: d.user_id,
      name: d.name || "ผู้สนับสนุนใจดี",
      // 🔥 AVATAR PRIORITY: users.avatar_url -> donators.avatar_url
      avatarUrl: d.users?.avatar_url || d.avatar_url || null,
      amount: Number(d.amount) || 0,
      createdAt: d.created_at,
    }));

    // 2. จัดเรียงข้อมูลลง Store
    setLeaderboard(groupDonators(normalizedData));
    
    // 3. ตรวจจับข้อมูลเข้าใหม่ (Highlight Logic)
    const currentIds = new Set(normalizedData.map(d => d.id));

    if (!isInitialLoadRef.current) {
      normalizedData.forEach((d) => {
        // ถ้าเป็น ID ใหม่ที่ไม่มีในรอบที่แล้ว และผู้ใช้เป็นคนบริจาคเอง (หรือคุณอยากให้ทุกคนเห็นไฟกะพริบก็ถอดเงื่อนไข user?.id ออกได้)
        if (!prevIdsRef.current.has(d.id) && d.userId === user?.id) {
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