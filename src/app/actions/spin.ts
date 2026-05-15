//src/app/actions/spin.ts
"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { db } from "@/src/db";
import { sql } from "drizzle-orm";

export async function logSpin(
  menuId: string,
  menuName: string,
  nation: string
) {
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
          } catch { }
        },
      },
    }
  );
  // ✅ กัน input เพี้ยนแบบเบาๆ
  if (
    typeof menuId !== "string" ||
    typeof menuName !== "string" ||
    typeof nation !== "string"
  ) {
    return;
  }


  // 1. Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // 🔥 SAFE FALLBACKS (NO NULL / NO EMPTY)
  let userName = "ผู้สุ่มลึกลับ";
  let avatarUrl: string | null = null;

  if (user) {
    const { data: profile } = await supabase
      .from("users")
      .select("name, avatar_url")
      .eq("id", user.id)
      .single();

    if (profile?.name && profile.name.trim() !== "") {
      userName = profile.name.trim();
    }

    if (profile?.avatar_url) {
      avatarUrl = profile.avatar_url;
    }
  }

  // 🔥 2. INSERT SNAPSHOT (ประวัติการสุ่มรายคน)
  const { error } = await supabase.from("spin_logs").insert({
    menu_id: menuId,
    user_id: user?.id || null,

    user_name: userName, // NEVER NULL / NEVER EMPTY
    avatar_url: avatarUrl,

    menu_name: menuName.trim() || "Secret Menu",
    nation: nation.trim() || "all",
  });

  if (error) {
    console.error("logSpin error:", error);
  }

  // 🔥 3. UPDATE GLOBAL STATS (อัปเดตยอดรวมสะสมเพื่อให้ตัวเลข Bar เติบโตจริง)
  // ใช้ Atomic Update ป้องกันปัญหา Race Condition เมื่อสุ่มพร้อมกันหลายคน
  try {
    await db.execute(sql`
      INSERT INTO stats (id, total_visits, total_spins)
      VALUES ('global', 0, 1)
      ON CONFLICT (id) DO UPDATE 
      SET total_spins = stats.total_spins + 1, updated_at = NOW()
    `);
  } catch (statError) {
    console.error("Update global stats error:", statError);
  }
}