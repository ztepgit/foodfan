// src/hooks/use-donations-realtime.ts
"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useDonationQueue } from "@/src/store/donation-queue";
import { useAuth } from "@/src/providers/auth-provider"; // ดึง supabase client จาก AuthProvider

export function useDonationsRealtime() {
  const { supabase } = useAuth();
  const setInitial = useDonationQueue((s) => s.setInitial);
  const addDonation = useDonationQueue((s) => s.addDonation);

  // 1. INITIAL FETCH: ดึง 30 คนล่าสุด
  useQuery({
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
      }));
    },
    staleTime: 1000 * 30, // 30 วินาที
    refetchOnWindowFocus: false,
  }).data && setInitial(useQuery({ queryKey: ["latest-donations"] }).data as any); // Set ค่าตั้งต้นเมื่อโหลดเสร็จ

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

          const newDonation = {
            id: payload.new.id,
            name: userData?.name || "ผู้สนับสนุนใจดี",
            amount: payload.new.amount,
            createdAt: payload.new.created_at,
          };

          // โยนเข้า Zustand Store ทันที
          addDonation(newDonation);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, addDonation]);
}