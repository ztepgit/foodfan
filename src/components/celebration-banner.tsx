// src/components/celebration-banner.tsx
"use client"

import { useRef, useState } from "react"
import { motion } from "framer-motion"
import { toPng } from "html-to-image"
import { Button } from "@/src/components/ui/button"
import { Heart, Download, ArrowLeft, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface CelebrationBannerProps {
  name: string
  amount: number
  avatar?: string | null; // 👈 เติม ? และ | null ให้รับค่าว่างได้
  onClose: () => void
}

export function CelebrationBanner({ name, amount, avatar, onClose }: CelebrationBannerProps) {
  const bannerRef = useRef<HTMLDivElement>(null)
  const [isSaving, setIsSaving] = useState(false)
  const { toast } = useToast()

  const handleSaveImage = async () => {
    if (!bannerRef.current) return

    try {
      setIsSaving(true)
      const dataUrl = await toPng(bannerRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        style: {
          transform: "scale(1)",
        }
      })

      const link = document.createElement("a")
      link.download = `foodfann-thankyou-${name}.png`
      link.href = dataUrl
      link.click()

      toast({
        title: "📸 บันทึกภาพสำเร็จ!",
        description: "ขอบคุณที่สนับสนุน Foodfann ครับ"
      })
    } catch (err) {
      console.error("Error saving image:", err)
      toast({
        title: "❌ เกิดข้อผิดพลาด",
        description: "ไม่สามารถบันทึกภาพได้ กรุณาลองใหม่อีกครั้ง",
        variant: "destructive"
      })
    } finally {
      setIsSaving(false)
    }
  }

  // 🌟 Helper สำหรับดึงตัวอักษรแรก กรณีไม่มีรูป
  const getInitials = (donorName?: string) => {
    if (!donorName) return "U";
    return donorName.charAt(0).toUpperCase();
  };

  return (
    <div className="w-full max-w-sm mx-auto text-center space-y-6">

      {/* 🌟 พื้นที่สำหรับแคปเจอร์รูปภาพ */}
      <div
        ref={bannerRef}
        className="bg-white p-2 rounded-[2rem] shadow-2xl"
      >
        {/* เปลี่ยนโทนจาก Orange เป็น Yellow/Cream */}
        <div className="bg-gradient-to-b from-yellow-50 to-white dark:from-yellow-950 dark:to-background p-8 rounded-3xl border-2 border-yellow-200 dark:border-yellow-500/20 relative overflow-hidden">

          {/* ของตกแต่งพื้นหลังแบนเนอร์ - ปรับเป็นโทนเหลือง/ทอง */}
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-yellow-300/30 rounded-full blur-2xl"></div>
          <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-amber-200/30 rounded-full blur-2xl"></div>

          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", bounce: 0.5 }}
            className="relative mx-auto w-32 h-32 mb-6 z-10"
          >
            {/* 🌟 เช็คเงื่อนไขว่ามีรูปหรือไม่ */}
            {avatar ? (
              <img
                src={avatar}
                alt="Donator Avatar"
                crossOrigin="anonymous"
                className="w-full h-full object-cover rounded-full border-4 border-white shadow-[0_0_20px_rgba(234,179,8,0.4)] bg-yellow-100"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center rounded-full border-4 border-white shadow-[0_0_20px_rgba(234,179,8,0.4)] bg-orange-500 text-white text-6xl font-bold">
                {getInitials(name)}
              </div>
            )}

            {/* Heart Badge - ปรับเป็นโทนเหลืองทอง */}
            <div className="absolute -bottom-2 -right-2 bg-gradient-to-br from-yellow-400 to-amber-500 text-white p-2.5 rounded-full shadow-lg border-2 border-white">
              <Heart className="w-5 h-5 fill-white" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="relative z-10"
          >
            <p className="text-sm font-bold text-amber-600 uppercase tracking-widest mb-2">
              ขอบคุณผู้สนับสนุนใจดี
             <br />
              [มนาปทายี ลภเต มนาปํ]
              <br />
              [ผู้ให้สิ่งที่ชอบใจ ย่อมได้สิ่งที่ชอบใจ]
            </p>
            <h1 className="text-3xl font-extrabold text-slate-800 dark:text-white mb-2 leading-tight">
              คุณ {name}
            </h1>
            
            {/* Amount Box - ปรับเป็นโทนเขียวที่เข้ากับสีเหลือง (Mint/Emerald) */}
            <div className="inline-block bg-emerald-50 dark:bg-emerald-950/40 px-6 py-2 rounded-2xl mt-1 border border-emerald-100 dark:border-emerald-800">
              <p className="text-sm font-medium text-emerald-800 dark:text-emerald-200">
                ยอดสนับสนุน <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 ml-1">฿{amount}</span>
              </p>
            </div>
          </motion.div>

          {/* Watermark - ปรับเป็นสีทองจางๆ */}
          <div className="mt-8 pt-4 border-t border-yellow-300 dark:border-yellow-900/50">
            <p className="text-[10px] font-bold text-yellow-500 uppercase tracking-widest">
              Powered by Foodfann
            </p>
          </div>
        </div>
      </div>

      {/* 🌟 พื้นที่ปุ่มกด */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="space-y-3 px-2"
      >
        <Button
          onClick={handleSaveImage}
          disabled={isSaving}
          className="w-full h-14 text-lg font-bold shadow-lg bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-600 hover:to-amber-700 text-white transition-all hover:scale-[1.02] active:scale-[0.98] rounded-xl"
        >
          {isSaving ? (
            <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> กำลังบันทึกภาพ...</>
          ) : (
            <><Download className="w-5 h-5 mr-2" /> บันทึกภาพความทรงจำ</>
          )}
        </Button>
        <Button
          variant="ghost"
          onClick={onClose}
          disabled={isSaving}
          className="w-full h-12 text-slate-500 hover:text-slate-800 font-medium"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> กลับไปดูผลงาน
        </Button>
      </motion.div>

    </div>
  )
}