// src/app/donate/page.tsx
"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { createBrowserClient } from "@supabase/ssr"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/src/components/ui/card"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Label } from "@/src/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { QrCode, Upload, Loader2, Heart, ArrowLeft, CheckCircle2, Edit3 } from "lucide-react"
import { verifyAndSaveDonation } from "@/src/app/actions/donations"
import { CelebrationBanner } from "@/src/components/celebration-banner"
import { Skeleton } from "@/src/components/ui/skeleton"

interface DonationResult {
  name: string;
  avatar: string;
  amount: number;
}

export default function DonatePage() {
  const [step, setStep] = useState<'preview' | 'payment'>('preview')
  const [userProfile, setUserProfile] = useState<{ name: string; avatar_url: string } | null>(null)
  const [isLoadingProfile, setIsLoadingProfile] = useState(true)
  const [amount, setAmount] = useState<string>("50")
  const [isVerifying, setIsVerifying] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [donationResult, setDonationResult] = useState<DonationResult | null>(null)
  
  const { toast } = useToast()
  const router = useRouter()

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  // 🌟 STEP 1: แก้ไข useEffect ให้รับมือกับ Auth Timing ได้เสถียรขึ้น
  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      try {
        // 🔥 ใช้ getSession (เสถียรกว่า getUser สำหรับหน้าที่มี Redirect บ่อยๆ)
        const { data: { session } } = await supabase.auth.getSession()

        // ❗ ถ้ายังไม่มี session อย่ารีบเตะออก รอแป๊บนึงเผื่อระบบกำลังเขียน Cookie
        if (!session?.user) {
          setTimeout(async () => {
            const { data: { session: retrySession } } = await supabase.auth.getSession()

            if (!retrySession?.user && isMounted) {
              toast({
                title: "กรุณาเข้าสู่ระบบก่อน",
                variant: "destructive"
              })
              router.push('/')
            } else if (retrySession?.user && isMounted) {
              // ถ้ารอบ 2 เจอ User ค่อยเรียกฟังก์ชันโหลดข้อมูลจริง
              loadUserData(retrySession.user.id)
            }
          }, 500)
          return
        }

        // ถ้าเปิดมาเจอ Session เลยก็โหลดข้อมูลทันที
        loadUserData(session.user.id)

      } catch (error) {
        console.error("Unexpected error:", error)
        if (isMounted) setIsLoadingProfile(false)
      }
    }

    // ฟังก์ชันย่อยสำหรับดึงข้อมูลตาราง Users
    const loadUserData = async (userId: string) => {
      const { data, error } = await supabase
        .from('users')
        .select('name, avatar_url')
        .eq('id', userId)
        .single()

      if (error) {
        console.error("Error fetching profile:", error)
        toast({
          title: "โหลดข้อมูลโปรไฟล์ไม่สำเร็จ",
          variant: "destructive"
        })
      } else if (isMounted) {
        setUserProfile(data)
      }
      if (isMounted) setIsLoadingProfile(false)
    }

    fetchProfile()

    return () => {
      isMounted = false
    }
  }, [supabase, router, toast])

  const handleMockVerify = async () => {
    if (!amount || isNaN(Number(amount))) {
      toast({ title: "กรุณาระบุจำนวนเงิน", variant: "destructive" })
      return
    }

    setIsVerifying(true)
    const result = await verifyAndSaveDonation(Number(amount))

    if (result.success) {
      setIsSuccess(true)
      toast({ title: "🎉 ขอบคุณมากครับ!", description: "ตรวจสอบสลิปสำเร็จ" })
      setDonationResult({
        name: result.donorName || "ผู้สนับสนุน",
        avatar: result.donorAvatar || "/placeholder-user.jpg",
        amount: Number(amount)
      })
    } else {
      toast({ title: "❌ เกิดข้อผิดพลาด", description: result.error, variant: "destructive" })
      setIsVerifying(false)
    }
  }

  if (isSuccess && donationResult) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <CelebrationBanner 
          name={donationResult.name}
          amount={donationResult.amount}
          avatar={donationResult.avatar}
          onClose={() => router.push('/')}
        />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <AnimatePresence mode="wait">
        
        {step === 'preview' && (
          <motion.div 
            key="preview"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="w-full max-w-md"
          >
            <Card className="border-border/60 shadow-2xl overflow-hidden">
              <div className="h-2 w-full bg-gradient-to-r from-orange-400 via-red-500 to-yellow-500" />
              <CardHeader className="text-center pb-2">
                <CardTitle className="text-2xl font-bold">ตรวจสอบความหล่อก่อนขึ้นจอ!</CardTitle>
                <CardDescription>ข้อมูลนี้จะปรากฏบน Hall of Fame และแบนเนอร์ขอบคุณของคุณ</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center py-6 space-y-4">
                <div className="relative">
                  {isLoadingProfile ? (
                    <Skeleton className="w-32 h-32 rounded-full" />
                  ) : (
                    <div className="w-32 h-32 rounded-full border-4 border-orange-500/20 p-1 shadow-inner">
                      <img 
                        src={userProfile?.avatar_url || "/placeholder-user.jpg"} 
                        alt="Current Avatar" 
                        className="w-full h-full rounded-full object-cover shadow-lg"
                      />
                    </div>
                  )}
                  {!isLoadingProfile && userProfile && (
                    <div className="absolute -bottom-1 -right-1 bg-green-500 text-white p-1.5 rounded-full border-2 border-white shadow-sm">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                  )}
                </div>
                <div className="text-center">
                  <p className="text-sm text-muted-foreground uppercase tracking-widest font-semibold">Display Name</p>
                  {/* 🌟 STEP 2: แก้ไขการแสดงชื่อ ไม่ให้โชว์ Anonymous หลอกตา */}
                  {isLoadingProfile ? (
                     <Skeleton className="h-8 w-40 mt-1 mx-auto" />
                  ) : userProfile?.name ? (
                     <h3 className="text-2xl font-extrabold text-foreground mt-1">
                       {userProfile.name}
                     </h3>
                  ) : (
                    <h3 className="text-2xl font-bold text-muted-foreground mt-1 italic">
                      ยังไม่ได้ตั้งชื่อ
                    </h3>
                  )}
                </div>
                <div className="bg-orange-50 dark:bg-orange-950/20 p-4 rounded-xl border border-orange-100 dark:border-orange-900/30 text-sm text-orange-800 dark:text-orange-200 text-center">
                  ชื่อและรูปภาพนี้จะโชว์ให้ทุกคนเห็นบนเว็บไซต์หลังจากคุณโดเนทสำเร็จ
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-3">
                {/* 🌟 STEP 3: ป้องกันไม่ให้ไปต่อ ถ้าไม่มีข้อมูลโปรไฟล์จริง */}
                <Button 
                  className="w-full h-14 bg-orange-500 hover:bg-orange-600 text-white font-bold text-lg shadow-lg disabled:opacity-50"
                  onClick={() => setStep('payment')}
                  disabled={isLoadingProfile || !userProfile?.name} 
                >
                  ใช้โปรไฟล์นี้ และไปหน้าชำระเงิน
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full h-12"
                  onClick={() => router.push('/profile/setup')}
                  disabled={isLoadingProfile}
                >
                  <Edit3 className="w-4 h-4 mr-2" /> แก้ไขชื่อ/รูปภาพก่อน
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
        )}

        {/* --- STEP 2 (Payment) โค้ดส่วนล่างคงเดิม --- */}
        {step === 'payment' && (
          <motion.div 
            key="payment"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="w-full max-w-md"
          >
             {/* ... โค้ดเดิม ... */}
            <Card className="border-border/60 shadow-2xl overflow-hidden">
              <div className="h-2 w-full bg-gradient-to-r from-orange-400 via-red-500 to-yellow-500" />
              <CardHeader className="relative">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="absolute left-2 top-2 rounded-full"
                  onClick={() => setStep('preview')}
                >
                  <ArrowLeft className="w-5 h-5" />
                </Button>
                <CardTitle className="text-2xl font-bold flex items-center justify-center gap-2 pt-4">
                  <Heart className="text-red-500 fill-red-500" /> สนับสนุน Foodfann
                </CardTitle>
                <CardDescription className="text-center">ขอบคุณสำหรับการสนับสนุนนักพัฒนาครับ</CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                <div className="grid grid-cols-3 gap-2">
                  {["20", "50", "100"].map((v) => (
                    <Button key={v} variant={amount === v ? "default" : "outline"} onClick={() => setAmount(v)} className="font-bold">
                      ฿{v}
                    </Button>
                  ))}
                </div>

                <div className="bg-white p-6 rounded-2xl flex flex-col items-center border-2 border-dashed border-muted">
                   <div className="w-48 h-48 bg-slate-100 flex items-center justify-center rounded-lg relative overflow-hidden">
                      <QrCode className="w-32 h-32 text-slate-300" />
                      <div className="absolute inset-0 flex items-center justify-center bg-white/40 backdrop-blur-[1px]">
                         <span className="text-xs font-bold text-slate-600 bg-white px-2 py-1 rounded shadow">PROMPTPAY Mockup</span>
                      </div>
                   </div>
                   <p className="mt-4 text-xs font-semibold text-muted-foreground uppercase tracking-widest">Scan to Pay ฿{amount}</p>
                </div>

                <div className="space-y-2 text-center">
                  <Label className="font-semibold block mb-1">อัปโหลดสลิปเพื่อยืนยัน</Label>
                  <div className="relative group cursor-pointer">
                    <Input type="file" className="hidden" id="slip-upload" />
                    <label htmlFor="slip-upload" className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed rounded-xl hover:bg-muted/50 transition-colors cursor-pointer">
                      <Upload className="w-6 h-6 text-muted-foreground mb-2" />
                      <span className="text-sm text-muted-foreground">เลือกไฟล์รูปภาพสลิป</span>
                    </label>
                  </div>
                </div>

                <Button 
                  className="w-full h-14 bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 font-bold text-lg shadow-lg text-white" 
                  onClick={handleMockVerify}
                  disabled={isVerifying}
                >
                  {isVerifying ? <><Loader2 className="mr-2 animate-spin" /> กำลังตรวจสอบสลิป...</> : "ส่งหลักฐานการโอนเงิน"}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}