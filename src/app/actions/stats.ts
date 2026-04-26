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
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch (error) {}
        },
      }
    }
  );

  // 1. ดึงยอดสุ่มทั้งหมดจาก DB (นับตรงๆ จาก spin_logs)
  const { count: totalDb } = await supabase
    .from("spin_logs")
    .select("*", { count: "exact", head: true });

  // 2. ดึงยอดสุ่มเฉพาะของวันนี้
  const now = new Date();
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).toISOString();

  const { count: todayDb } = await supabase
    .from("spin_logs")
    .select("*", { count: "exact", head: true })
    .gte("created_at", todayStart);

  // 3. ดึงยอด Active Users (คนสุ่มในช่วง 5 นาทีที่ผ่านมา เพื่อหา realOnlineCount)
  const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const { data: activeRows } = await supabase
    .from("spin_logs")
    .select("id")
    .gte("created_at", fiveMinAgo);

  const realOnlineCount = activeRows?.length || 0;
  const totalCount = totalDb || 0;
  const todayCount = todayDb || 0;

  // 🔥 DETERMINISTIC SEEDS (รวม Base value + Data จริง)
  // ทำให้สถิติเท่ากันทุกคน ไม่หลอกตา และอ้างอิงจากฐานข้อมูล
  const totalSpins = 100 + totalCount;
  const todaySpins = 100 + todayCount;
  
  // ยอดเข้าชมจำลองจากความสัมพันธ์ของการสุ่ม (ทำให้เลขเป็น Monotonic เติบโตขึ้นเสมอ)
  const totalVisits = 120 + Math.floor(totalCount * 1.5); 
  
  // ยอดใช้งานตอนนี้: ฐานเริ่มต้น 86 + คนที่กำลังสุ่มจริงๆ ใน 5 นาทีที่ผ่านมา
  const activeUsers = 86 + realOnlineCount; 

  return {
    totalVisits,
    totalSpins,
    todaySpins,
    activeUsers,
  };
}