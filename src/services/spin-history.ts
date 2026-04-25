// src/services/spin-history.ts
import { createBrowserClient } from "@supabase/ssr";
import type { FoodNation } from "@/src/types";

export async function fetchSpinHistory(limit = 5) {
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const { data, error } = await supabase
    .from("spin_logs")
    .select(`
      id,
      created_at,
      user_name,
      avatar_url,
      menu_name,
      nation
    `)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);

  return (data || []).map((row: any) => {
    const userName =
      row.user_name && row.user_name.trim() !== ""
        ? row.user_name
        : "ผู้สุ่มลึกลับ";

    return {
      id: row.id,
      userName,
      avatarUrl: row.avatar_url || null,
      menuName: row.menu_name || "Secret Menu",
      nation: (row.nation as FoodNation) || "all",
      timestamp: row.created_at,
    };
  });
}