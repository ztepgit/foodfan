// src/providers/auth-provider.tsx
"use client"

import { createContext, useContext, useEffect, useMemo, useState } from "react"
import { createBrowserClient } from "@supabase/ssr"
import type { User, SupabaseClient } from "@supabase/supabase-js"

type AuthContextType = {
  user: User | null
  isLoading: boolean
  supabase: SupabaseClient // 🌟 แจกจ่าย Supabase Client ให้ทั้งแอปใช้ตัวเดียวกัน
  signOut: () => Promise<void> // 🌟 แจกจ่ายฟังก์ชัน SignOut
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // สร้าง Instance เดียว ใช้ตลอดกาล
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
      // 🔥 เปลี่ยนจาก getSession เป็น getUser เพื่อบังคับเช็ค User จริงๆ ทันทีที่โหลดหน้าเว็บ
      const { data: { user }, error } = await supabase.auth.getUser()
      
      if (!mounted) return

      if (error) {
        // ถ้าเกิด Error (เช่น Cookie หมดอายุ) ก็ปล่อยผ่านให้ user เป็น null
        console.error("Auth init error:", error.message)
      }

      setUser(user ?? null)
      setIsLoading(false)
    }

    init()

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!mounted) return

        setUser(session?.user ?? null)
        setIsLoading(false)
      }
    )

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [supabase])

  // 🔥 ฟังก์ชัน signOut กลาง เรียกใช้แล้ว UI อัปเดตทันที
  const signOut = async () => {
    await supabase.auth.signOut()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, supabase, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

// Custom Hook แบบมี Safety Check
export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}