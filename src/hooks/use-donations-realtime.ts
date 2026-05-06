// src/hooks/use-donations-realtime.ts
"use client";

import { useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLeaderboardStore } from "@/src/store/donation-queue";
import { useAuth } from "@/src/providers/auth-provider";
// 🌟 ลบการ import groupDonators ทิ้งแบบถาวร!
import { getLeaderboard } from "@/src/app/actions/donations"; 

export function useDonationsHybrid() {
  const { supabase, user } = useAuth();
  const queryClient = useQueryClient();
  
  const setLeaderboard = useLeaderboardStore((s) => s.setLeaderboard);
  const setRecentQueue = useLeaderboardStore((s) => s.setRecentQueue);
  const addHighlight = useLeaderboardStore((s) => s.addHighlight);

  const prevIdsRef = useRef<Record<string, boolean>>({});
  const isInitialLoadRef = useRef(true);

  // ==========================================
  // 1. LEADERBOARD (Single Source of Truth จาก Backend)
  // ==========================================
  const { data: leaderboardData, isLoading: isLeaderboardLoading } = useQuery({
    queryKey: ["leaderboard"], // ✅ เปลี่ยน Query Key ตามคำแนะนำ
    queryFn: async () => {
      // 🌟 ใช้ Database Ranking จาก Server Action ตรงๆ
      const data = await getLeaderboard();
      return data;
    },
    refetchInterval: 15000, 
    staleTime: 4000,
    refetchOnWindowFocus: true,
  });

  // ==========================================
  // 2. RECENT DONATIONS (แยก Query สำหรับคิวล่าสุด)
  // ==========================================
  const { data: recentData, isLoading: isRecentLoading } = useQuery({
    queryKey: ["recent-donations"], // ✅ แยกวง ไม่ยุ่งกับ Leaderboard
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
        .eq('status', 'verified')
        .order("verified_at", { ascending: false })
        .limit(30); 

      if (error) throw error;
      return data;
    },
    refetchInterval: 15000, 
    staleTime: 4000,
    refetchOnWindowFocus: true,
  });

  // ==========================================
  // 3. REALTIME SUBSCRIPTION (ทำหน้าที่แค่ "สะกิด" ให้ Refetch)
  // ==========================================
  useEffect(() => {
    // ✅ แก้ไข Syntax ให้ถูกต้องตามคำแนะนำ ป้องกัน Bug "cannot add postgres_changes"
    const channel = supabase.channel('payments-updates');

    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'payments',
        filter: 'status=eq.verified'
      },
      () => {
        // ทันทีที่มีการ Verify บิล -> สั่ง Invalidate เพื่อดึงข้อมูลสดๆ จาก DB ใหม่
        queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
        queryClient.invalidateQueries({ queryKey: ["recent-donations"] });
      }
    );

    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, queryClient]);

  // ==========================================
  // 4. อัปเดต Leaderboard ลง Store (NO TRANSFORMATION)
  // ==========================================
  useEffect(() => {
    if (leaderboardData) {
      // ✅ ส่งเข้า Store ตรงๆ ไม่มีการ Group, ไม่มี Reduce, ไม่คิด Rank บน Frontend
      setLeaderboard(leaderboardData as any);
    }
  }, [leaderboardData, setLeaderboard]);

  // ==========================================
  // 5. อัปเดต Recent Queue ลง Store (พร้อมระบบ Highlight)
  // ==========================================
  useEffect(() => {
    if (!recentData) return;

    // Normalize ข้อมูลสำหรับ Feed กิจกรรมล่าสุด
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

    if (!isInitialLoadRef.current) {
      normalizedRecent.forEach((d: any) => {
        if (!prevIdsRef.current[d.id] && d.userId === user?.id) {
          addHighlight(d.id);
        }
      });
    }

    prevIdsRef.current = currentIds;
    isInitialLoadRef.current = false;

    setRecentQueue(normalizedRecent);
  }, [recentData, setRecentQueue, addHighlight, user?.id]);

  return { isLoading: isLeaderboardLoading || isRecentLoading };
}