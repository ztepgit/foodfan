// src/hooks/use-donations-realtime.ts
"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useDonationQueue } from "@/src/store/donation-queue";
import { useAuth } from "@/src/providers/auth-provider";

export function useDonationsRealtime() {
  const { supabase, user } = useAuth();
  const setInitial = useDonationQueue((s) => s.setInitial);
  const addDonation = useDonationQueue((s) => s.addDonation);

  // 1. INITIAL FETCH: ดึง 30 คนล่าสุด
  const { isLoading, data: queryData } = useQuery({
    queryKey: ["latest-donations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('donations')
        .select(`
          id,
          amount,
          created_at,
          user_id,
          users (
            name,
            avatar_url
          )
        `)
        .eq('status', 'verified')
        .order('created_at', { ascending: false })
        .limit(30);

      if (error) throw error;

      return data.map((d: any) => ({
        id: d.id,
        name: d.users?.name || "ผู้สนับสนุนใจดี",
        amount: d.amount,
        createdAt: d.created_at,
        isSelf: false
      }));
    },
    staleTime: 1000 * 30,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (queryData) {
      setInitial(queryData as any);
    }
  }, [queryData, setInitial]);

  // 2. REALTIME LAYER: ดักฟังคนโดเนทใหม่
  useEffect(() => {
    const channel = supabase
      .channel('public:donations')
      .on(
        'postgres_changes',
        {
          event: '*', // ดักฟังทุก Event
          schema: 'public',
          table: 'donations',
        },
        async (payload) => {
          // 🚨 สายสืบที่ 1: ดักดูว่ามี Event เด้งเข้ามาไหม (ถ้าไม่เด้ง แปลว่าลืมเปิด Replication ใน Supabase)
          console.log("🔥 REALTIME PAYLOAD RECEIVED:", payload);

          const row = payload.new as any;
          if (!row || row.status !== 'verified') {
            console.log("⚠️ Ignored: Not verified or empty row");
            return;
          }

          // 🚨 สายสืบที่ 2: ดักจับ RLS Error เผื่อว่าระบบบล็อกไม่ให้ดึงชื่อ
          const { data: userData, error: userError } = await supabase
            .from('users')
            .select('name, avatar_url')
            .eq('id', row.user_id)
            .single();

          if (userError) {
            console.error("❌ RLS Blocked User Fetch:", userError);
          }

          const donorName = userData?.name || "ผู้สนับสนุนใจดี";

          const newDonation = {
            id: row.id,
            name: donorName,
            amount: row.amount,
            createdAt: row.created_at,
            isSelf: row.user_id === user?.id
          };

          // 🚨 สายสืบที่ 3: เช็คว่าดันเข้า Zustand สำเร็จ
          console.log("✅ ADDING TO ZUSTAND:", newDonation);
          addDonation(newDonation);
        }
      )
      .subscribe((status) => {
        // 🚨 สายสืบที่ 4: เช็คสถานะการเชื่อมต่อ (ต้องขึ้น SUBSCRIBED)
        console.log("📡 REALTIME STATUS:", status);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, addDonation, user?.id]);

  return { isLoading };
}