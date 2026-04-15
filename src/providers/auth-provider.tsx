// src/providers/auth-provider.tsx
"use client"

import { createContext, useContext, useEffect, useMemo, useState } from "react"
import { createBrowserClient } from "@supabase/ssr"
import type { User } from "@supabase/supabase-js" // 🌟 Import Type User ของ Supabase

type AuthContextType = {
  user: User | null // 🌟 เปลี่ยนจาก any เป็น User | null
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null) // 🌟 เปลี่ยนจาก any
  const [isLoading, setIsLoading] = useState(true)

  const supabase = useMemo(() => {
    return createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  }, [])

  useEffect(() => {
    let mounted = true

    // โหลด session ครั้งแรก
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setUser(data.session?.user ?? null)
      setIsLoading(false)
    })

    // subscribe auth change
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return
      setUser(session?.user ?? null)
      setIsLoading(false) // 🌟 เผื่อกรณีเปลี่ยนสถานะแล้วยังค้าง Load อยู่
    })

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [supabase])

  return (
    <AuthContext.Provider value={{ user, isLoading }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)