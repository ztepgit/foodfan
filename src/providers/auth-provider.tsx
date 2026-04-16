// src/providers/auth-provider.tsx
"use client"

import { createContext, useContext, useEffect, useMemo, useState } from "react"
import { createBrowserClient } from "@supabase/ssr"
import type { User, SupabaseClient } from "@supabase/supabase-js"

type AuthContextType = {
  user: User | null
  isLoading: boolean
  supabase: SupabaseClient
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => {
    return createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  }, [])

  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    const init = async () => {
      try {
        // ⚡ 1. เร็วสุด: อ่าน session จาก local/cookie ก่อนเลย
        const { data: { session } } = await supabase.auth.getSession()

        if (!mounted) return

        if (session?.user) {
          setUser(session.user)
          setIsLoading(false)
          return // 🔥 สำคัญ: ถ้ามีใน local แล้ว จบงานทันที ไม่ต้องยิง Server ซ้ำซ้อน
        }

        // 🔒 2. Fallback: ถ้า Local ไม่มี (หรือหมดอายุ) ลองถาม Server ดูอีกรอบให้ชัวร์
        const { data: { user }, error } = await supabase.auth.getUser()

        if (!mounted) return

        if (error) {
          console.warn("Auth Init Warning:", error.message)
        }

        setUser(user ?? null)
      } catch (error) {
        console.error("Unexpected Auth Error:", error)
        if (mounted) setUser(null)
      } finally {
        // ✅ ปลดล็อก UI เสมอ ไม่ว่าจะสำเร็จหรือเกิด Error (กันหน้าค้างที่ Skeleton)
        if (mounted) setIsLoading(false)
      }
    }

    init()

    // 🔄 3. Listener ตัวนี้จะคอยเฝ้าระวังแบบ Realtime (เช่น ตอน Token Refresh หรือสลับ Tab)
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!mounted) return
        setUser(session?.user ?? null)
        setIsLoading(false) // 🔥 เพิ่มตรงนี้: ถ้า Listener ทำงานก่อน init() จะได้ปลดล็อก UI ทันที
      }
    )

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [supabase])

  const signOut = async () => {
    setIsLoading(true) // โชว์สถานะโหลดนิดนึงตอนกำลังออกจากระบบ
    await supabase.auth.signOut()
    setUser(null)
    setIsLoading(false) // UI อัปเดตเป็นปุ่ม "เข้าสู่ระบบ" ทันที
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, supabase, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}