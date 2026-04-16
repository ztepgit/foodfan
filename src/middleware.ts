// src/middleware.ts
import { NextResponse, type NextRequest } from "next/server"
import { createServerClient } from "@supabase/ssr"

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const url = request.nextUrl
  
  const currentNext = url.searchParams.get("next")
  const targetPath = currentNext || url.pathname

  // =========================
  // 🔐 PROTECTED: /login (แก้ปัญหาล็อกอินแล้วค้างอยู่หน้าเดิม)
  // =========================
  if (url.pathname.startsWith("/login")) {
    if (user) {
      // ถ้าล็อกอินแล้ว ให้เด้งไปหน้าที่ตั้งใจไว้ หรือหน้าแรกทันที
      const redirectUrl = new URL(targetPath !== "/login" ? targetPath : "/", request.url)
      return NextResponse.redirect(redirectUrl)
    }
    return supabaseResponse
  }

  // =========================
  // 🔐 PROTECTED: /donate
  // =========================
  if (url.pathname.startsWith("/donate")) {
    if (!user) {
      const redirectUrl = new URL("/login", request.url)
      redirectUrl.searchParams.set("next", targetPath)
      return NextResponse.redirect(redirectUrl)
    }

    const { data: profile } = await supabase
      .from("users")
      .select("name")
      .eq("id", user.id)
      .single()

    if (!profile?.name) {
      const redirectUrl = new URL("/profile/setup", request.url)
      redirectUrl.searchParams.set("next", targetPath)
      return NextResponse.redirect(redirectUrl)
    }
  }

  // =========================
  // 🔐 PROTECTED: /profile/setup
  // =========================
  if (url.pathname.startsWith("/profile/setup")) {
    if (!user) {
      const redirectUrl = new URL("/login", request.url)
      redirectUrl.searchParams.set("next", targetPath)
      return NextResponse.redirect(redirectUrl)
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}