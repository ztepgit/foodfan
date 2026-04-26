// src/app/api/public/promptpay/route.ts
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function GET() {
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

  const { data, error } = await supabase
    .from("app_config")
    .select("value")
    .eq("key", "promptpay")
    .single();

  if (error || !data) {
    return NextResponse.json({ id: "", name: "ยังไม่ได้ตั้งค่าบัญชี" });
  }

  try {
    const parsed = JSON.parse(data.value);
    return NextResponse.json(parsed);
  } catch (e) {
    return NextResponse.json({ id: "", name: "ข้อมูลบัญชีไม่ถูกต้อง" });
  }
}