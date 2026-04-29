// src/lib/search-donators.ts
import { SupabaseClient } from "@supabase/supabase-js";

export async function searchDonators(supabase: SupabaseClient, query: string) {
  if (!query || query.length < 2) return [];

  const { data, error } = await supabase
    .from("donators")
    .select(`
      user_id,
      name,
      avatar_url,
      amount
    `)
    .ilike("name", `%${query}%`) // ค้นหาเฉพาะชื่อที่มีคำนี้
    .limit(100); // ดึงมาก่อนเผื่อคนคนนี้จ่ายหลายรอบ

  if (error) {
    console.error("Search Donators Error:", error);
    return [];
  }

  // ✅ GROUP + SUM (ยุบรวมยอดเงินของคนเดียวกัน)
  const grouped = data.reduce((acc: any[], cur: any) => {
    // 🌟 ใช้ uniqueKey เหมือนตอนทำ Hall of Fame เพื่อรองรับ Fake Data (ที่ไม่มี user_id)
    const uniqueKey = cur.user_id || `fake_${cur.name}`;
    const existing = acc.find((x) => x.id === uniqueKey);

    if (existing) {
      existing.totalAmount += Number(cur.amount) || 0;
    } else {
      acc.push({
        id: uniqueKey,
        userId: cur.user_id,
        name: cur.name || "Anonymous",
        avatarUrl: cur.avatar_url,
        totalAmount: Number(cur.amount) || 0,
      });
    }

    return acc;
  }, []);

  // ✅ Sort ยอดรวมจากมากไปน้อย แล้วส่งคืนแค่ 20 อันดับแรก
  return grouped
    .sort((a, b) => b.totalAmount - a.totalAmount)
    .slice(0, 20);
}