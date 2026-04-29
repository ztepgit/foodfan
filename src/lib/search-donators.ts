// src/lib/search-donators.ts
import { SupabaseClient } from "@supabase/supabase-js";

export async function searchDonators(supabase: SupabaseClient, query: string) {
  const { data, error } = await supabase
    .from("donators")
    .select(`
        id, 
        name, 
        amount, 
        avatar_url, 
        user_id,
        created_at
    `)
    .ilike("name", `%${query}%`) // ค้นหาแบบ Case-insensitive
    .limit(20); // ดึงมาแค่ 20 ผลลัพธ์พอ ไม่กินโควต้า

  if (error) {
      console.error("Search Donators Error:", error);
      return [];
  }

  return data.map((d: any) => ({
      id: d.id,
      userId: d.user_id,
      name: d.name || "Anonymous",
      avatarUrl: d.avatar_url,
      totalAmount: Number(d.amount) || 0,
      createdAt: d.created_at,
  }));
}