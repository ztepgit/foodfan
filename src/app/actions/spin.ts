// src/app/actions/spin.ts
"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function logSpin(menuId: string, menuName: string, nation: string) {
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

  // 1. Get current user session
  const { data: { user } } = await supabase.auth.getUser();

  // 2. Extract snapshot user data if logged in
  let userName = "ผู้สุ่มลึกลับ";
  let avatarUrl = null;

  if (user) {
    // Attempt to fetch latest profile info from users table for the snapshot
    const { data: profile } = await supabase
      .from('users')
      .select('name, avatar_url')
      .eq('id', user.id)
      .single();

    if (profile) {
      userName = profile.name || userName;
      avatarUrl = profile.avatar_url || null;
    }
  }

  // 3. Write Snapshot to DB
  await supabase.from("spin_logs").insert({
    menu_id: menuId,
    user_id: user?.id || null,
    // 🔥 SNAPSHOT DATA
    user_name: userName,
    avatar_url: avatarUrl,
    menu_name: menuName, 
    nation: nation,     
  });
}