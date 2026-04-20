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

  // 1. INITIAL FETCH
  const { isLoading, data: queryData } = useQuery({
    queryKey: ["latest-donators"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("donators")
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
        .order("created_at", { ascending: false })
        .limit(30);

      if (error) throw error;

      return (data || []).map((d: any) => ({
        id: d.id,
        name: d.users?.name || "ผู้สนับสนุนใจดี",
        amount: d.amount,
        createdAt: d.created_at,
        isSelf: false,
      }));
    },
    staleTime: 1000 * 30,
    refetchOnWindowFocus: false,
  });

  // 🔥 กัน overwrite realtime (merge ให้ถูกต้องโดยไม่ส่ง Function เข้า setInitial)
  useEffect(() => {
    if (!queryData) return;

    // 🌟 ดึงค่าล่าสุดจาก Store โดยตรงเพื่อเอามา Merge
    const currentQueue = useDonationQueue.getState().queue;
    const map = new Map(currentQueue.map((d) => [d.id, d]));
    
    queryData.forEach((d: any) => {
      if (!map.has(d.id)) {
        map.set(d.id, d);
      }
    });

    // แปลงกลับเป็น Array แล้วเรียงลำดับใหม่ให้แน่ใจว่าอันใหม่สุดอยู่บนเสมอ
    const mergedArray = Array.from(map.values()).sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    setInitial(mergedArray);
  }, [queryData, setInitial]);

  // 2. REALTIME
  useEffect(() => {
    const channel = supabase
      .channel("public:donators")
      .on(
        "postgres_changes",
        {
          event: "INSERT", // 🔥 เอาเฉพาะ insert กัน event ซ้ำ
          schema: "public",
          table: "donators",
        },
        async (payload) => {
          console.log("🔥 REALTIME PAYLOAD:", payload);

          if (!payload.new) return;

          const row = payload.new as any;

          // 🔥 ใช้ maybeSingle กัน error ถ้า user ไม่มี
          const { data: userData, error: userError } = await supabase
            .from("users")
            .select("name, avatar_url")
            .eq("id", row.user_id)
            .maybeSingle();

          if (userError) {
            console.error("❌ USER FETCH ERROR:", userError);
          }

          const newDonation = {
            id: row.id,
            name: userData?.name || "ผู้สนับสนุนใจดี",
            amount: row.amount,
            createdAt: row.created_at || new Date().toISOString(),
            isSelf: row.user_id === user?.id,
          };

          console.log("✅ ADDING:", newDonation);
          addDonation(newDonation);
        }
      )
      .subscribe((status) => {
        console.log("📡 REALTIME STATUS:", status);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, addDonation, user?.id]);

  return { isLoading };
}