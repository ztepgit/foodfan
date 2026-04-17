// src/app/auth/callback/route.ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  let next = requestUrl.searchParams.get('next') ?? '/' // 🌟 รับค่า next

  // 🛡️ ป้องกัน Open Redirect Vulnerability (บังคับให้เป็น Relative Path ในเว็บเราเท่านั้น)
  if (!next.startsWith('/') || next.startsWith('//')) {
    next = '/'
  }
  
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
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    // 🚨 2. จัดการ Error กรณีลิงก์หมดอายุ หรือกดซ้ำ
    if (error) {
      console.error("Auth Callback Error:", error.message)
      // เด้งกลับไปหน้า login พร้อมพารามิเตอร์ให้ toast ฝั่ง Client ทำงาน (หน้า Login ของคุณทำรอไว้แล้ว)
      const errorUrl = new URL('/login', request.url)
      errorUrl.searchParams.set('error', 'true')
      errorUrl.searchParams.set('error_description', error.message)
      return NextResponse.redirect(errorUrl)
    }
  }

  // 🌟 3. Redirect ไปที่ค่า next (เช่น /donate) ได้อย่างปลอดภัย
  return NextResponse.redirect(new URL(next, request.url))
}