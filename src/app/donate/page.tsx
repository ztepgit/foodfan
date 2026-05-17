// src/app/donate/page.tsx
"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/src/components/ui/card"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Label } from "@/src/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Upload, Loader2, ArrowLeft, CheckCircle2, Edit3 } from "lucide-react"
import { verifyAndSaveDonation } from "@/src/app/actions/donations"
import { CelebrationBanner } from "@/src/components/celebration-banner"
import { Skeleton } from "@/src/components/ui/skeleton"
import { useAuth } from "@/src/providers/auth-provider"
// 🌟 1. นำเข้าคอมโพเนนต์ Avatar ตามมาตรฐานของ shadcn/ui
import { Avatar, AvatarFallback, AvatarImage } from "@/src/components/ui/avatar"

interface DonationResult {
  name: string;
  avatar: string | null;
  amount: number;
}

export default function DonatePage() {
  const [step, setStep] = useState<'preview' | 'payment'>('preview')
  const [userProfile, setUserProfile] = useState<{ name: string; avatar_url: string | null } | null>(null)
  const [isLoadingProfile, setIsLoadingProfile] = useState(true)

  // สถานะการชำระเงิน
  const [amount, setAmount] = useState<string>("50")
  const [isCustomAmount, setIsCustomAmount] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [donationResult, setDonationResult] = useState<DonationResult | null>(null)

  // สถานะเก็บ QR และการตั้งค่าของบัญชีแอดมิน
  const [qr, setQr] = useState<string | null>(null);
  const [promptpay, setPromptpay] = useState<{ id: string; name: string } | null>(null);

  const { toast } = useToast()
  const router = useRouter()

  // ดึง supabase ออกมาจาก useAuth เพื่อให้ใช้ Connection/Session ตัวเดียวกัน
  const { user, isLoading: isAuthLoading, supabase } = useAuth()

  // 1. โหลดข้อมูล Profile
  useEffect(() => {
    if (isAuthLoading) return;
    let isMounted = true;

    const fetchProfileData = async () => {
      const userId = user?.id;
      if (!userId) {
        if (isMounted) setIsLoadingProfile(false);
        return;
      }

      const { data, error } = await supabase
        .from('users')
        .select('name, avatar_url')
        .eq('id', userId)
        .single()

      if (!isMounted) return;

      if (error) {
        console.error("Error fetching profile:", error)
        toast({ title: "โหลดข้อมูลโปรไฟล์ไม่สำเร็จ", variant: "destructive" })
      } else {
        setUserProfile(data)
      }
      setIsLoadingProfile(false)
    }

    fetchProfileData();
    return () => { isMounted = false; }
  }, [user, isAuthLoading, supabase, toast])

  // 2. โหลดการตั้งค่า PromptPay จาก Backend
  useEffect(() => {
    fetch("/api/public/promptpay")
      .then(res => res.json())
      .then(setPromptpay)
      .catch(console.error);
  }, []);

  // 3. ปั้น QR Code แบบ Realtime เมื่อจำนวนเงินเปลี่ยน
  useEffect(() => {
    if (!promptpay || !promptpay.id || !amount || Number(amount) <= 0) {
      setQr(null);
      return;
    }

    // โหลด Module แบบ Dynamic ลดขนาดแบนด์วิดท์
    import("@/src/lib/promptpay").then(({ generatePromptPayQR }) => {
      generatePromptPayQR(promptpay.id, Number(amount)).then(setQr);
    });
  }, [amount, promptpay]);

  const handleMockVerify = async () => {
    if (!amount || Number(amount) <= 0) {
      toast({ title: "กรุณาระบุจำนวนเงินที่ถูกต้อง", variant: "destructive" })
      return
    }

    setIsVerifying(true)

    const result = await verifyAndSaveDonation(Number(amount))

    if (result.success) {
      setIsSuccess(true)
      toast({ title: "🎉 ขอบคุณมากครับ!", description: "ตรวจสอบสลิปสำเร็จ" })
      setDonationResult({
        name: result.donorName || "ผู้สนับสนุน",
        avatar: result.donorAvatar || null,
        amount: Number(amount)
      })
    } else {
      toast({ title: "❌ เกิดข้อผิดพลาด", description: result.error, variant: "destructive" })
      setIsVerifying(false)
    }
  }

  // 🌟 5. Reusable Helper สำหรับดึงและจัดการตัวอักษรแรก (Fallback Initials) ทำงานอย่างเสถียร
  const getInitials = (name?: string | null) => {
    if (!name?.trim()) return "U";
    return name.trim().charAt(0).toUpperCase();
  };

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

        {/* --- STEP 1: PREVIEW PROFILE --- */}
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
                  {isLoadingProfile || isAuthLoading ? (
                    <Skeleton className="w-32 h-32 rounded-full" />
                  ) : (
                    /* 🌟 2 & 6. นำคอมโพเนนต์ Avatar มาจัดวางโครงสร้างแบบไร้รอยต่อ
                       4. คงดีไซน์ดั้งเดิม ขนาด 128x128 (w-32 h-32), เงา และเส้นขอบส้มจางๆ ไว้อย่างสมบูรณ์ */
                    <Avatar className="w-32 h-32 border-4 border-orange-500/20 p-1 shadow-inner bg-background rounded-full overflow-hidden">
                      <AvatarImage
                        src={userProfile?.avatar_url || undefined}
                        alt={userProfile?.name || "User Avatar"}
                        className="w-full h-full rounded-full object-cover shadow-lg"
                      />
                      {/* 🌟 3 & 7 & 8. AvatarFallback จะจัดกึ่งกลางอัตโนมัติด้วย Flexbox ของ shadcn
                         แสดงผลสีส้มสะดุดตา ตัวหนังสือหนาใหญ่ (text-5xl) และป้องกันการเบลอหรือเลื่อนตำแหน่ง */}
                      <AvatarFallback className="w-full h-full bg-orange-500 text-white text-5xl font-black tracking-wider select-none rounded-full flex items-center justify-center shadow-lg">
                        {getInitials(userProfile?.name)}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  {/* 🌟 9. รองรับการทำงานร่วมกับ Verification Badge เดิมได้อย่างราบรื่น */}
                  {!isLoadingProfile && !isAuthLoading && userProfile && (
                    <div className="absolute -bottom-1 -right-1 bg-green-500 text-white p-1.5 rounded-full border-2 border-white shadow-sm z-10">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                  )}
                </div>
                <div className="text-center">
                  <p className="text-sm text-muted-foreground uppercase tracking-widest font-semibold">Display Name</p>
                  {isLoadingProfile || isAuthLoading ? (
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
                <Button
                  className="w-full h-14 bg-orange-500 hover:bg-orange-600 text-white font-bold text-lg shadow-lg disabled:opacity-50"
                  onClick={() => setStep('payment')}
                  disabled={isLoadingProfile || isAuthLoading || !userProfile?.name}
                >
                  ใช้โปรไฟล์นี้ และไปหน้าชำระเงิน
                </Button>
                <Button
                  variant="outline"
                  className="w-full h-12"
                  onClick={() => router.push('/profile/setup?next=/donate')}
                  disabled={isLoadingProfile || isAuthLoading}
                >
                  <Edit3 className="w-4 h-4 mr-2" /> แก้ไขชื่อ/รูปภาพก่อน
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
        )}

        {/* --- STEP 2: PAYMENT & QR --- */}
        {step === 'payment' && (
          <motion.div
            key="payment"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="w-full max-w-md"
          >
            <Card className="border-slate-200/80 shadow-xl overflow-hidden rounded-[2rem] bg-white">
              <div className="h-2 w-full bg-gradient-to-r from-blue-600 via-teal-500 to-emerald-500" />

              <CardHeader className="relative pb-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute left-4 top-4 rounded-full text-slate-500 hover:bg-slate-100"
                  onClick={() => setStep('preview')}
                >
                  <ArrowLeft className="w-5 h-5" />
                </Button>
                <CardTitle className="text-2xl font-bold flex items-center justify-center gap-2 pt-4 text-slate-800">
                  โดเนทขึ้นจอ!
                </CardTitle>
                <CardDescription className="text-center text-slate-500">
                  ชื่อของท่านจะปรากฏบนเว็บ และได้รับป้ายขอบคุณ
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6 px-6 sm:px-8 pb-8 pt-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {["20", "50", "100"].map((v) => (
                    <Button
                      key={v}
                      variant={!isCustomAmount && amount === v ? "default" : "outline"}
                      onClick={() => {
                        setAmount(v)
                        setIsCustomAmount(false)
                      }}
                      className={
                        !isCustomAmount && amount === v
                          ? "bg-slate-800 hover:bg-slate-900 font-bold shadow-sm"
                          : "font-semibold text-slate-600 border-slate-200 hover:bg-slate-50"
                      }
                    >
                      ฿{v}
                    </Button>
                  ))}
                  <Button
                    variant={isCustomAmount ? "default" : "outline"}
                    onClick={() => setIsCustomAmount(true)}
                    className={
                      isCustomAmount
                        ? "bg-slate-800 hover:bg-slate-900 font-bold shadow-sm"
                        : "font-semibold text-slate-600 border-slate-200 hover:bg-slate-50"
                    }
                  >
                    ระบุเอง
                  </Button>
                </div>

                <AnimatePresence>
                  {isCustomAmount && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-2 mt-2 mx-1 pt-2">
                        <Label htmlFor="custom-amount" className="font-semibold text-slate-600">ระบุจำนวนเงิน (บาท)</Label>
                        <Input
                          id="custom-amount"
                          type="text"
                          inputMode="numeric"
                          value={amount}
                          onChange={(e) => {
                            const value = e.target.value
                            if (/^\d*$/.test(value)) {
                              setAmount(value)
                            }
                          }}
                          placeholder="เช่น 20"
                          className="font-black text-2xl h-14 text-center bg-slate-50 border-slate-200 focus-visible:ring-emerald-500 text-slate-800"
                        />
                        <p className="text-xs text-slate-400 text-center">ขั้นต่ำ 1 บาท</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="bg-slate-50/50 w-full p-6 rounded-3xl flex flex-col items-center border border-slate-200 shadow-sm">
                  <div className="mb-4 flex items-center gap-2 bg-[#003D7C] text-white text-sm px-3 py-1.5 rounded-full border border-[#113566]/10">
                    PromptPay
                  </div>

                  <div className={`w-48 h-48 flex items-center justify-center rounded-2xl relative transition-all duration-300 ${qr ? "bg-white p-2 shadow-sm border border-slate-200" : "bg-slate-100 border border-dashed border-slate-300"
                    }`}>
                    {qr ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={qr} alt="PromptPay QR" className="w-full h-full object-contain mix-blend-multiply" />
                      </>
                    ) : (
                      <span className="text-xs font-medium text-slate-400 text-center px-4">
                        {Number(amount) > 0 ? "กำลังสร้าง QR Code..." : "กรุณาระบุจำนวนเงิน"}
                      </span>
                    )}
                  </div>

                  <div className="mt-5 text-center w-full">
                    <p className="text-sm font-semibold text-slate-500 truncate px-2">
                      {promptpay?.name || "กำลังโหลดข้อมูลบัญชี..."}
                    </p>
                    {Number(amount) > 0 && (
                      <p className="text-3xl font-black text-slate-800 mt-1">
                        ฿ {Number(amount).toLocaleString()}
                      </p>
                    )}
                    <p className="text-[11px] font-medium text-slate-400 mt-2">
                      สแกนเพื่อชำระเงินอย่างปลอดภัย
                    </p>
                  </div>
                </div>

                <div className="space-y-2 text-center pt-2">
                  <Label className="font-semibold text-slate-700 block mb-1">อัปโหลดสลิปเพื่อยืนยัน</Label>
                  <div className="relative group cursor-pointer">
                    <Input type="file" className="hidden" id="slip-upload" accept="image/*" />
                    <label htmlFor="slip-upload" className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-slate-300 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer bg-white">
                      <Upload className="w-6 h-6 text-slate-400 mb-2 group-hover:text-emerald-600 transition-colors" />
                      <span className="text-sm text-slate-500 font-medium">คลิกเพื่อเลือกไฟล์สลิปโอนเงิน</span>
                    </label>
                  </div>
                </div>

                <Button
                  className="w-full h-14 bg-emerald-600 hover:bg-emerald-700 font-bold text-lg shadow-md text-white rounded-xl transition-all"
                  onClick={handleMockVerify}
                  disabled={isVerifying || !qr}
                >
                  {isVerifying ? <><Loader2 className="mr-2 w-5 h-5 animate-spin" /> กำลังตรวจสอบ...</> : "แจ้งโอนเงิน"}
                </Button>

                <p className="text-xs text-center text-slate-400 mt-3 flex items-center justify-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  ระบบจะตรวจสอบความถูกต้องของสลิปโดยอัตโนมัติ
                </p>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}