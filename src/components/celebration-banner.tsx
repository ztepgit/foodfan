// src/components/celebration-banner.tsx
"use client"

import { useRef, useState } from "react"
import { motion } from "framer-motion"
import { toPng } from "html-to-image"
import { Button } from "@/src/components/ui/button"
import { Heart, Download, ArrowLeft, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useI18n } from "@/src/i18n/context" // 🌟 นำเข้า useI18n

interface CelebrationBannerProps {
  name: string
  amount: number
  avatar?: string | null;
  onClose: () => void
}

export function CelebrationBanner({ name, amount, avatar, onClose }: CelebrationBannerProps) {
  const { t } = useI18n(); // 🌟 เรียกใช้ t function
  const bannerRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const [isSaving, setIsSaving] = useState(false)
  const { toast } = useToast()

  const handleSaveImage = async () => {
    if (!bannerRef.current) return

    if (imageRef.current && !imageRef.current.complete) {
      await new Promise((resolve) => {
        imageRef.current!.onload = resolve;
        imageRef.current!.onerror = resolve;
      });
    }

    try {
      setIsSaving(true)

      await new Promise((resolve) => requestAnimationFrame(resolve));
      await new Promise((resolve) => setTimeout(resolve, 50));

      const dataUrl = await toPng(bannerRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        style: {
          transform: "scale(1)",
        },
        skipAutoScale: true,
      })

      const link = document.createElement("a")
      link.download = `foodfan-thankyou-${name}.png`
      link.href = dataUrl
      link.click()

      toast({
        title: t("celebration.saveSuccessTitle"), // 🌟 แทนที่ภาษาไทย
        description: t("celebration.saveSuccessDesc") // 🌟 แทนที่ภาษาไทย
      })
    } catch (err) {
      console.error("Error saving image:", err)
      toast({
        title: t("celebration.saveErrorTitle"), // 🌟 แทนที่ภาษาไทย
        description: t("celebration.saveErrorDesc"), // 🌟 แทนที่ภาษาไทย
        variant: "destructive"
      })
    } finally {
      setIsSaving(false)
    }
  }

  const getInitials = (donorName?: string) => {
    if (!donorName) return "U";
    return donorName.charAt(0).toUpperCase();
  };

  return (
    <div className="w-full max-w-sm mx-auto text-center space-y-6">

      {/* พื้นที่สำหรับแคปเจอร์รูปภาพ */}
      <div
        ref={bannerRef}
        className="bg-white p-2 rounded-[2rem] shadow-2xl"
      >
        <div className="bg-gradient-to-b from-pink-300 via-pink-100 to-pink-50 dark:from-pink-900 dark:via-pink-950 dark:to-background p-8 rounded-3xl border-2 border-pink-300 dark:border-pink-500/30 relative overflow-hidden flex flex-col items-center">

          {/* ของตกแต่งพื้นหลังแบนเนอร์ */}
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-pink-400/30 rounded-full blur-2xl pointer-events-none"></div>
          <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-rose-300/40 rounded-full blur-2xl pointer-events-none"></div>

          {/* 🌟 1. ขอบพระคุณสำหรับการสนับสนุนเซิร์ฟเวอร์ (บนสุด) */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="relative z-10 mb-6"
          >
            <p className="text-xl font-extrabold text-pink-700 dark:text-pink-400 uppercase tracking-widest">
              {t("celebration.thankYouTop")}
            </p>
            <p className="text-xl font-extrabold text-pink-700 dark:text-pink-400 uppercase tracking-widest">
              {t("celebration.thankYouBottom")}
            </p>
          </motion.div>

          {/* 🌟 2. Avatar (ถัดลงมา) */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", bounce: 0.5 }}
            className="relative mx-auto w-32 h-32 mb-8 z-10"
          >
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                ref={imageRef}
                key={avatar}
                src={`${avatar}${avatar.includes('?') ? '&' : '?'}t=${new Date().getTime()}`}
                alt="Donator Avatar"
                crossOrigin="anonymous"
                className="w-full h-full object-cover rounded-full border-4 border-white shadow-[0_0_20px_rgba(244,63,94,0.45)] bg-pink-100"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center rounded-full border-4 border-white shadow-[0_0_20px_rgba(244,63,94,0.45)] bg-pink-500 text-white text-6xl font-bold">
                {getInitials(name)}
              </div>
            )}

            <div className="absolute -bottom-2 -right-2 bg-gradient-to-br from-pink-400 to-rose-500 text-white p-2.5 rounded-full shadow-lg border-2 border-white">
              <Heart className="w-5 h-5 fill-white" />
            </div>
          </motion.div>

          {/* 🌟 3. รายละเอียดชื่อ, จำนวนเงิน และบาลี (ล่างสุด) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="relative z-10 w-full flex flex-col items-center space-y-5"
          >
            {/* ชื่อผู้สนับสนุน */}
            <h1 className="text-3xl font-extrabold text-slate-800 dark:text-white leading-tight">
              {t("celebration.khun")} {name}
            </h1>

            {/* กล่องจำนวนเงิน */}
            <div className="inline-block bg-emerald-50 dark:bg-emerald-950/40 px-8 py-3 rounded-2xl border border-emerald-100 dark:border-emerald-800 shadow-sm">
              <p className="text-sm font-medium text-emerald-800 dark:text-emerald-200 flex items-center justify-center">
                {t("celebration.supported")} <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400 ml-2 drop-shadow-sm">฿{amount.toLocaleString("en-US")}</span>
              </p>
            </div>

            {/* บาลี + คำแปล */}
            <div className="pt-2">
              <p className="text-sm font-bold text-pink-700 dark:text-pink-400 uppercase tracking-widest leading-relaxed">
                [{t("celebration.pali")}]
                <br />
                [{t("celebration.translation")}]
              </p>
            </div>
          </motion.div>

          {/* Watermark */}
          <div className="w-full mt-8 pt-5 border-t border-pink-400/60 dark:border-pink-900/50 relative z-10">
            <p className="text-[10px] font-bold text-pink-600 dark:text-pink-400 uppercase tracking-widest">
              WWW.FOODFAN.FAN
            </p>
          </div>
        </div>
      </div>

      {/* พื้นที่ปุ่มกด */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="space-y-3 px-2"
      >
        <Button
          onClick={handleSaveImage}
          disabled={isSaving}
          className="w-full h-14 text-lg font-bold shadow-lg bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white transition-all hover:scale-[1.02] active:scale-[0.98] rounded-xl"
        >
          {isSaving ? (
            <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> {t("celebration.savingImage")}</>
          ) : (
            <><Download className="w-5 h-5 mr-2" /> {t("celebration.saveImageBtn")}</>
          )}
        </Button>
        <Button
          variant="ghost"
          onClick={onClose}
          disabled={isSaving}
          className="w-full h-12 text-slate-500 hover:text-slate-800 font-medium"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> {t("celebration.backBtn")}
        </Button>
      </motion.div>

    </div>
  )
}