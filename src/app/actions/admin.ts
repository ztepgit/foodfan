// src/app/actions/admin.ts
"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function savePromptPayConfig(id: string, name: string) {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll() {}
      }
    }
  );

  const payload = JSON.stringify({ id, name });
  
  // บันทึกหรืออัปเดตตาราง app_config
  const { error } = await supabase
    .from('app_config')
    .upsert({ 
      key: 'promptpay', 
      value: payload,
      updated_at: new Date().toISOString()
    }, { onConflict: 'key' });

  if (error) return { success: false, error: error.message };
  return { success: true };
}