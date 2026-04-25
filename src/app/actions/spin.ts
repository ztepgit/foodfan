"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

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

  // 🔥 INSERT SNAPSHOT (FULLY GUARDED)
  const { error } = await supabase.from("spin_logs").insert({
    menu_id: menuId,
    user_id: user?.id || null,

    user_name: userName, // NEVER NULL / NEVER EMPTY
    avatar_url: avatarUrl,

    menu_name: menuName?.trim() || "Secret Menu",
    nation: nation || "all",
  });

  if (error) {
    console.error("logSpin error:", error);
  }
}