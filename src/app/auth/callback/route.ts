// src/app/auth/callback/route.ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const next = requestUrl.searchParams.get('next') ?? '/' // 🌟 รับค่า next
  
  if (code) {
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() { return cookieStore.getAll() },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          },
        },
      }
    )

    // 🌟 1. แลก Code เป็น Session และบันทึก Cookie 
    // เมื่อสำเร็จแล้ว เราจะไม่เช็คโปรไฟล์ตรงนี้ เพื่อให้ User เข้าหน้าแรกได้ทันที
    await supabase.auth.exchangeCodeForSession(code)
  }


  // 🌟 2.Redirect ไปที่ค่า next (เช่น /donate) แทนที่จะเป็น /
  return NextResponse.redirect(new URL(next, request.url))
}