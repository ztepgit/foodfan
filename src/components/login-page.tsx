// src/components/login-page.tsx
"use client"

import { useState, useEffect } from "react"
import Link from "next/link" // 🌟 1. อิมพอร์ต Link สำหรับทำระบบ Routing ของ Next.js
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/src/components/ui/card"
import { Label } from "@/src/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Mail, Loader2, Utensils } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useAuth } from "@/src/providers/auth-provider"
import { useI18n } from "@/src/i18n/context" // 🌟 นำเข้า useI18n

export function LoginPage() {
  const { t } = useI18n() // 🌟 เรียกใช้ t function
  const searchParams = useSearchParams()
  const next = searchParams.get('next') || '/'
  const [email, setEmail] = useState("")
  const [isMagicLinkLoading, setIsMagicLinkLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const { toast } = useToast()

  const { supabase } = useAuth()

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const error = urlParams.get('error');
      const errorDescription = urlParams.get('error_description');

      if (error) {
        setTimeout(() => {
          toast({
            title: t("login.errorTitle"),
            description: errorDescription
              ? decodeURIComponent(errorDescription.replace(/\+/g, ' '))
              : t("login.errorDescDefault"),
            variant: "destructive"
          });
        }, 100);

        window.history.replaceState(null, '', window.location.pathname);
      }
    }
  }, [toast, t]); // 🌟 เพิ่ม t เข้าไปใน dependency array

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) {
      toast({ title: t("login.toastEnterEmail"), variant: "destructive" })
      return
    }

    setIsMagicLinkLoading(true)
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${next}`,
      },
    })

    if (error) {
      toast({ title: t("login.errorTitle"), description: error.message, variant: "destructive" })
    } else {
      toast({ title: t("login.emailSentTitle"), description: t("login.emailSentDesc") })
      setEmail("")
    }
    setIsMagicLinkLoading(false)
  }

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${next}`,
      },
    })

    if (error) {
      toast({ title: t("login.errorTitle"), description: error.message, variant: "destructive" })
      setIsGoogleLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md shadow-xl border-border/60 overflow-hidden bg-card">
        <div className="h-1.5 w-full bg-gradient-to-r from-orange-400 via-red-500 to-yellow-500"></div>

        <CardHeader className="space-y-2 text-center pb-6 pt-8">
          <CardTitle className="text-2xl font-extrabold tracking-tight text-foreground flex items-center justify-center gap-2">
            <Utensils className="h-6 w-6 text-orange-500" />
            {t("login.formTitle")}
          </CardTitle>
          <CardDescription className="text-muted-foreground text-sm">
            {t("login.formDesc")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 px-6 sm:px-8 pb-8">

          {/* ปุ่ม Google Login */}
          <Button
            type="button"
            className="w-full h-12 text-white text-base font-medium shadow-md transition-transform hover:-translate-y-0.5"
            style={{ backgroundColor: '#4285F4' }}
            onClick={handleGoogleLogin}
            disabled={isMagicLinkLoading || isGoogleLoading}
          >
            {isGoogleLoading ? (
              <Loader2 className="mr-3 h-5 w-5 animate-spin" />
            ) : (
              <div className="bg-white p-1 rounded-sm mr-3 flex items-center justify-center">
                <svg width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.7 17.74 9.5 24 9.5z"></path>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                </svg>
              </div>
            )}
            {t("login.googleBtn")}
          </Button>

          {/* เส้นคั่นกลาง */}
          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-3 text-muted-foreground font-medium">
                {t("login.orEmail")}
              </span>
            </div>
          </div>

          {/* Magic Link */}
          <form onSubmit={handleMagicLink} className="space-y-4">
            <div className="space-y-2 text-left">
              <Label htmlFor="email" className="text-foreground font-medium">{t("login.emailLabel")}</Label>
              <Input
                id="email"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 bg-background border-input focus-visible:ring-ring"
                disabled={isMagicLinkLoading || isGoogleLoading}
              />
            </div>
            <Button
              type="submit"
              variant="outline"
              className="w-full h-12 border-input text-foreground hover:bg-accent hover:text-accent-foreground shadow-sm font-medium"
              disabled={isMagicLinkLoading || isGoogleLoading}
            >
              {isMagicLinkLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-muted-foreground" />
              ) : (
                <Mail className="mr-2 h-4 w-4 text-muted-foreground" />
              )}
              {t("login.magicLinkBtn")}
            </Button>
          </form>

          {/* 🌟 2. เพิ่มข้อความ Privacy Policy ตรงนี้ (วางไว้ล่างสุดของ CardContent) */}
          <div className="pt-2 text-center text-xs text-muted-foreground">
            {t("login.policyPreText")}{" "}
            <Link 
              href="/privacy-policy" 
              className="underline underline-offset-4 hover:text-primary transition-colors"
            >
              {t("login.policyLink")}
            </Link>
            {" "}{t("login.policyPostText")}
          </div>

        </CardContent>
      </Card>
    </div>
  )
}