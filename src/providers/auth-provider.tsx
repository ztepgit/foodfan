// src/providers/auth-provider.tsx
"use client"

import { createContext, useContext, useEffect, useMemo, useState } from "react"
import { createBrowserClient } from "@supabase/ssr"
import type { User, SupabaseClient } from "@supabase/supabase-js"
import { useRouter } from "next/navigation" // 🌟 1. นำเข้า useRouter

type AuthContextType = {
  user: User | null
  isLoading: boolean
  supabase: SupabaseClient
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter() // 🌟 2. เรียกใช้ router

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
        const { data: { session } } = await supabase.auth.getSession()

        if (!mounted) return

        if (session?.user) {
          setUser(session.user)
          setIsLoading(false)
          return 
        }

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
        if (mounted) setIsLoading(false)
      }
    }

    init()

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!mounted) return
        setUser(session?.user ?? null)
        setIsLoading(false)

        // 🌟 3. หัวใจสำคัญ: ซิงค์สถานะกับ Server เพื่อไม่ให้ Middleware ทำงานผิดพลาด
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
          router.refresh()
        }
      }
    )

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [supabase, router])

  const signOut = async () => {
    setIsLoading(true) 
    await supabase.auth.signOut()
    setUser(null)
    setIsLoading(false) 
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