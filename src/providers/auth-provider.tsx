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
      // ⚡ เร็ว: อ่าน session จาก local ก่อนเลย
      const { data: { session } } = await supabase.auth.getSession()

      if (!mounted) return

      if (session?.user) {
        setUser(session.user)
        setIsLoading(false)
        return // 🔥 สำคัญ: ถ้ามีใน local แล้ว ไม่ต้องยิง getUser ให้เสียเวลา
      }

      // 🔒 fallback: ถ้าไม่มี session ใน local ค่อยเช็คกับ server ตรงๆ
      const { data: { user } } = await supabase.auth.getUser()

      if (!mounted) return

      setUser(user ?? null)
      setIsLoading(false)
    }

    init()

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!mounted) return
        setUser(session?.user ?? null)
      }
    )

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [supabase])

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

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}