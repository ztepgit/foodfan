// src/hooks/use-donations-realtime.ts
"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useDonationQueue } from "@/src/store/donation-queue";
import { useAuth } from "@/src/providers/auth-provider"; // ดึง supabase client จาก AuthProvider

export function useDonationsRealtime() {
  const { supabase, user } = useAuth(); // 🌟 ดึง user มาด้วยเพื่อเช็ค isSelf
  const setInitial = useDonationQueue((s) => s.setInitial);
  const addDonation = useDonationQueue((s) => s.addDonation);

  // 1. INITIAL FETCH: ดึง 30 คนล่าสุด
  const { isLoading, data: queryData } = useQuery({
    queryKey: ["latest-donations"],
    queryFn: async () => {
      // ดึงจากตาราง donations โดยดึงชื่อคนโดเนทมาด้วย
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
        .eq('status', 'verified') // เอาเฉพาะคนที่จ่ายเงินแล้ว
        .order('created_at', { ascending: false })
        .limit(30);

      if (error) throw error;

      // จัดรูป Format ให้ตรงกับ interface Donator
      return data.map((d: any) => ({
        id: d.id,
        name: d.users?.name || "ผู้สนับสนุนใจดี",
        amount: d.amount,
        createdAt: d.created_at,
        isSelf: false // ค่า Initial ไม่ต้อง Highlight (หลีกเลี่ยงกระพริบตอนโหลดหน้าแรก)
      }));
    },
    staleTime: 1000 * 30, // 30 วินาที
    refetchOnWindowFocus: false,
  });

  // ใช้ useEffect ฝังค่า Initial อย่างปลอดภัย (ไม่กวน render phase)
  useEffect(() => {
    if (queryData) {
      setInitial(queryData as any);
    }
  }, [queryData, setInitial]);

  // 2. REALTIME LAYER: ดักฟังคนโดเนทใหม่
  useEffect(() => {
    // ดักฟังตาราง donations เมื่อมี Insert ใหม่ และ status เป็น verified
    const channel = supabase
      .channel('public:donations')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'donations',
          filter: 'status=eq.verified',
        },
        async (payload) => {
          // มีคนโดเนทใหม่! แต่เราต้องไปดึงชื่อเค้ามาก่อน
          const { data: userData } = await supabase
            .from('users')
            .select('name, avatar_url')
            .eq('id', payload.new.user_id)
            .single();

          const donorName = userData?.name || "ผู้สนับสนุนใจดี";

          const newDonation = {
            id: payload.new.id,
            name: donorName,
            amount: payload.new.amount,
            createdAt: payload.new.created_at,
            // 🌟 เช็คว่า User ID ที่เพิ่งจ่ายตัง ตรงกับ User ที่ล็อกอินในเครื่องนี้ไหม
            isSelf: payload.new.user_id === user?.id 
          };

          // โยนเข้า Zustand Store ทันที
          addDonation(newDonation);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, addDonation, user?.id]);

  return { isLoading }; // 🌟 ส่ง isLoading ออกไปให้ Component ใช้
}