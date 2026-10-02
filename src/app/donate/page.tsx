// src/app/donate/page.tsx
"use client"

import { useState, useEffect, Suspense, useRef } from "react"
import { useRouter, useSearchParams } from "next/navigation" 
import { motion, AnimatePresence } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/src/components/ui/card"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Label } from "@/src/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Loader2, ArrowLeft, CheckCircle2, Edit3 } from "lucide-react"
import { CelebrationBanner } from "@/src/components/celebration-banner"
import { Skeleton } from "@/src/components/ui/skeleton"
import { useAuth } from "@/src/providers/auth-provider"
import { Avatar, AvatarFallback, AvatarImage } from "@/src/components/ui/avatar"
import { createCheckoutSession } from "@/src/app/actions/stripe"
import { useI18n } from "@/src/i18n/context" // 🌟 นำเข้า useI18n

interface DonationResult {
  name: string;
  avatar: string | null;
  amount: number;
}

function DonateContent() {
  const { t } = useI18n() // 🌟 เรียกใช้ t function
  const [step, setStep] = useState<'preview' | 'payment'>('preview')
  const [userProfile, setUserProfile] = useState<{ name: string; avatar_url: string | null } | null>(null)
  const [isLoadingProfile, setIsLoadingProfile] = useState(true)

  const [amount, setAmount] = useState<string>("50")
  const [isCustomAmount, setIsCustomAmount] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  
  const [isSuccess, setIsSuccess] = useState(false)
  const [donationResult, setDonationResult] = useState<DonationResult | null>(null)
  const [isPolling, setIsPolling] = useState(false)

  const { toast } = useToast()
  const router = useRouter()
  const searchParams = useSearchParams() 
  const { user, isLoading: isAuthLoading, supabase } = useAuth()

  const pollingTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    const paymentStatus = searchParams.get('payment')
    const urlAmount = searchParams.get('amount')

    if (paymentStatus === 'success' && userProfile && user?.id) {
      const finalAmount = urlAmount ? Number(urlAmount) : Number(amount)
      setIsPolling(true) 

      const checkDonationStatus = async (attemptsLeft: number) => {
        try {
          const { data, error } = await supabase
            .from('donators')
            .select('id')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .single()

          if (attemptsLeft === 0) {
              setDonationResult({
                name: userProfile.name || t("donate.anonymous"),
                avatar: userProfile.avatar_url || null,
                amount: finalAmount || 0 
              })
              setIsSuccess(true)
              setIsPolling(false)
              toast({ title: t("donate.toastSuccessTitle"), description: t("donate.toastSuccessDesc") })
              router.replace('/donate', { scroll: false })
          } else {
             pollingTimeoutRef.current = setTimeout(() => checkDonationStatus(attemptsLeft - 1), 1000)
          }

        } catch (e) {
             pollingTimeoutRef.current = setTimeout(() => checkDonationStatus(attemptsLeft - 1), 1000)
        }
      }

      checkDonationStatus(5)

      return () => {
        if (pollingTimeoutRef.current) clearTimeout(pollingTimeoutRef.current)
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, userProfile, user?.id, t]) // 🌟 ใส่ t ใน dependency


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
        toast({ title: t("donate.toastProfileError"), variant: "destructive" })
      } else {
        setUserProfile(data)
      }
      setIsLoadingProfile(false)
    }

    fetchProfileData();
    return () => { isMounted = false; }
  }, [user, isAuthLoading, supabase, toast, t]) // 🌟 ใส่ t ใน dependency

  const handleStripeCheckout = async () => {
    if (!amount || Number(amount) <= 0) {
      toast({ title: t("donate.toastInvalidAmount"), variant: "destructive" })
      return
    }

    setIsVerifying(true)

    try {
      await createCheckoutSession(Number(amount), userProfile?.name || t("donate.anonymous"), user!.id)
    } catch (error: any) {
      console.error(error);
      toast({ title: t("donate.toastErrorTitle"), description: error.message || t("donate.toastErrorDesc"), variant: "destructive" });
      setIsVerifying(false) 
    }
  }

  const getInitials = (name?: string | null) => {
    if (!name?.trim()) return "U";
    return name.trim().charAt(0).toUpperCase();
  };

  if (isPolling) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 space-y-4">
        <Loader2 className="w-12 h-12 text-emerald-500 animate-spin" />
        <p className="text-lg font-medium text-slate-600 animate-pulse">{t("donate.processing")}</p>
      </div>
    )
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
                <CardTitle className="text-2xl font-bold">{t("donate.previewTitle")}</CardTitle>
                <CardDescription>{t("donate.previewDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center py-6 space-y-4">
                <div className="relative">
                  {isLoadingProfile || isAuthLoading ? (
                    <Skeleton className="w-32 h-32 rounded-full" />
                  ) : (
                    <Avatar className="w-32 h-32 border-4 border-orange-500/20 p-1 shadow-inner bg-background rounded-full overflow-hidden">
                      <AvatarImage
                        src={userProfile?.avatar_url || undefined}
                        alt={userProfile?.name || "User Avatar"}
                        className="w-full h-full rounded-full object-cover shadow-lg"
                      />
                      <AvatarFallback className="w-full h-full bg-orange-500 text-white text-5xl font-black tracking-wider select-none rounded-full flex items-center justify-center shadow-lg">
                        {getInitials(userProfile?.name)}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  {!isLoadingProfile && !isAuthLoading && userProfile && (
                    <div className="absolute -bottom-1 -right-1 bg-green-500 text-white p-1.5 rounded-full border-2 border-white shadow-sm z-10">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                  )}
                </div>
                <div className="text-center">
                  <p className="text-sm text-muted-foreground uppercase tracking-widest font-semibold">{t("donate.displayName")}</p>
                  {isLoadingProfile || isAuthLoading ? (
                    <Skeleton className="h-8 w-40 mt-1 mx-auto" />
                  ) : userProfile?.name ? (
                    <h3 className="text-2xl font-extrabold text-foreground mt-1">
                      {userProfile.name}
                    </h3>
                  ) : (
                    <h3 className="text-2xl font-bold text-muted-foreground mt-1 italic">
                      {t("donate.unnamed")}
                    </h3>
                  )}
                </div>
                <div className="bg-orange-50 dark:bg-orange-950/20 p-4 rounded-xl border border-orange-100 dark:border-orange-900/30 text-sm text-orange-800 dark:text-orange-200 text-center">
                  {t("donate.previewNotice")}
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-3">
                <Button
                  className="w-full h-14 bg-orange-500 hover:bg-orange-600 text-white font-bold text-lg shadow-lg disabled:opacity-50"
                  onClick={() => setStep('payment')}
                  disabled={isLoadingProfile || isAuthLoading || !userProfile?.name}
                >
                  {t("donate.useProfileBtn")}
                </Button>
                <Button
                  variant="outline"
                  className="w-full h-12"
                  onClick={() => router.push('/profile/setup?next=/donate')}
                  disabled={isLoadingProfile || isAuthLoading}
                >
                  <Edit3 className="w-4 h-4 mr-2" /> {t("donate.editProfileBtn")}
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
        )}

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
                  {t("donate.paymentTitle")}
                </CardTitle>
                <CardDescription className="text-center text-slate-500">
                  {t("donate.paymentDesc")}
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
                    {t("donate.customAmount")}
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
                        <Label htmlFor="custom-amount" className="font-semibold text-slate-600">{t("donate.enterAmount")}</Label>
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
                          placeholder={t("donate.amountPlaceholder")}
                          className="font-black text-2xl h-14 text-center bg-slate-50 border-slate-200 focus-visible:ring-emerald-500 text-slate-800"
                        />
                        <p className="text-xs text-slate-400 text-center">{t("donate.minAmount")}</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <Button
                  className="w-full h-14 bg-emerald-600 hover:bg-emerald-700 font-bold text-lg shadow-md text-white rounded-xl transition-all mt-4"
                  onClick={handleStripeCheckout}
                  disabled={isVerifying || !amount || Number(amount) <= 0}
                >
                  {isVerifying ? <><Loader2 className="mr-2 w-5 h-5 animate-spin" /> {t("donate.redirecting")}</> : t("donate.confirmBtn")}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function DonatePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin" /></div>}>
      <DonateContent />
    </Suspense>
  )
}