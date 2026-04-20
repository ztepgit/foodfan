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

  // 2. REALTIME LAYER: ดักฟังคนโดเนทใหม่ (รองรับทั้งระบบจ่ายเงินช้าและเร็ว)
  useEffect(() => {
    const channel = supabase
      .channel('public:donations')
      .on(
        'postgres_changes',
        {
          // 🌟 1. ดักฟังทุก Event (INSERT, UPDATE) 
          event: '*',
          schema: 'public',
          table: 'donations',
          // 🌟 2. ลบ filter ออก เพื่อให้ดักฟังได้แม้ตอนแรกจะเป็น pending
        },
        async (payload) => {
          // ดึงแถวข้อมูลใหม่มาเช็ค
          const row = payload.new as any;

          // 🌟 3. กรองฝั่ง Client: เอาเฉพาะที่ถูกลบไปแล้วมีข้อมูล หรือสถานะเพิ่งเปลี่ยนเป็น verified
          if (!row || row.status !== 'verified') return;

          // ไปดึงชื่อคนโดเนทมา (ใช้ Single เพื่อความเร็ว)
          const { data: userData } = await supabase
            .from('users')
            .select('name, avatar_url')
            .eq('id', row.user_id)
            .single();

          const donorName = userData?.name || "ผู้สนับสนุนใจดี";

          const newDonation = {
            id: row.id,
            name: donorName,
            amount: row.amount,
            createdAt: row.created_at,
            isSelf: row.user_id === user?.id
          };

          // โยนเข้า Zustand Store ทันที 
          // (ไม่ต้องห่วงเรื่องข้อมูลซ้ำเพราะใน store มี if (state.queue.find) กันไว้แล้ว)
          addDonation(newDonation);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, addDonation, user?.id]);

  return { isLoading };
}