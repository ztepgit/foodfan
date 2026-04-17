// src/providers/auth-provider.tsx
"use client"

import { createContext, useContext, useEffect, useMemo, useState } from "react"
import { createBrowserClient } from "@supabase/ssr"
import type { User, SupabaseClient } from "@supabase/supabase-js"
import { useRouter } from "next/navigation" // 🌟 เพิ่ม useRouter

type AuthContextType = {
  user: User | null
  isLoading: boolean
  supabase: SupabaseClient
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter() // 🌟 เตรียม Router ไว้ใช้ตอน SignOut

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

    // 🌟 พระเอกของเราคือตัวนี้: onAuthStateChange
    const { data: listener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return
        
        // อัปเดต State ทันทีที่เกิด Event (Login/Logout/Refresh)
        setUser(session?.user ?? null)
        setIsLoading(false)

        // 🌟 เพิ่มความชัวร์: ถ้าเป็น Event SIGN_IN ให้สั่ง Refresh เบาๆ แบบแบ็คกราวด์
        // เพื่อให้ Server Components ทั้งแอปดึง Cookie ใหม่ไปใช้
        if (event === 'SIGNED_IN') {
           router.refresh();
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
    
    // 🌟 บังคับ Refresh และพากลับหน้าแรก เพื่อเคลียร์ทุกอย่างให้สะอาดหมดจด เหมือนใน esyq!
    router.push('/')
    router.refresh()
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