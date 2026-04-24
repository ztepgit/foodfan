"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function getLiveStats() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch (error) {}
        },
      }
    }
  );

  const now = new Date();
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).toISOString();

  // 1. Total Spins (ยอดสุ่มรวมทั้งหมด)
  const { count: totalSpins } = await supabase
    .from("spin_logs")
    .select("*", { count: "exact", head: true });

  // 2. Today Spins (ยอดสุ่มวันนี้)
  const { count: todaySpins } = await supabase
    .from("spin_logs")
    .select("*", { count: "exact", head: true })
    .gte("created_at", todayStart);

  // 3. Active Users (ผู้ใช้ที่กำลังสุ่มในช่วง 5 นาทีที่ผ่านมา)
  const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const { data: activeRows } = await supabase
    .from("spin_logs")
    .select("id")
    .gte("created_at", fiveMinAgo);

  const activeUsers = activeRows?.length || 0;

  // 4. Total Visits (จำลองยอดเข้าชมโดยอิงจากจำนวนการสุ่ม คูณด้วย 3 + ฐานตั้งต้น)
  const baseTotalSpins = totalSpins || 0;
  const totalVisits = baseTotalSpins * 3 + 1200;

  return {
    totalSpins: baseTotalSpins,
    todaySpins: todaySpins || 0,
    activeUsers: Math.max(1, activeUsers), // อย่างน้อยที่สุดต้องมีผู้ใช้ 1 คน (คือตัวเขาเอง)
    totalVisits,
  };
}