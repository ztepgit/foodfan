"use server";

// ใช้การดึง Client ตามโครงสร้างที่มีในโปรเจกต์ของคุณ
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function logSpin(menuId: string) {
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

  await supabase.from("spin_logs").insert({
    menu_id: menuId,
  });
}