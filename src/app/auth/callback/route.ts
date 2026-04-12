// src/app/auth/callback/route.ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  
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

    // 1. แลก Code เป็น Session
    const { data: { session }, error: authError } = await supabase.auth.exchangeCodeForSession(code)

    if (!authError && session) {
      // 2. 🌟 ตรวจสอบว่า User คนนี้มีชื่อ (name) ในตาราง public.users หรือยัง
      const { data: userProfile } = await supabase
        .from('users')
        .select('name')
        .eq('id', session.user.id)
        .single()

      // 3. ถ้ายังไม่มีชื่อ ให้ส่งไปหน้าตั้งค่าโปรไฟล์
      if (!userProfile?.name) {
        return NextResponse.redirect(new URL('/profile/setup', request.url))
      }
    }
  }

  // ถ้ามีชื่อแล้ว หรือเกิดข้อผิดพลาด ให้กลับไปหน้าแรก
  return NextResponse.redirect(new URL('/', request.url))
}