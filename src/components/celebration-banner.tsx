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
  avatar?: string | null;
  onClose: () => void
}

export function CelebrationBanner({ name, amount, avatar, onClose }: CelebrationBannerProps) {
  const bannerRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLImageElement>(null) // 🌟 1. ใช้เช็คสถานะการโหลดของ <img>
  const [isSaving, setIsSaving] = useState(false)
  const { toast } = useToast()

  const handleSaveImage = async () => {
    if (!bannerRef.current) return

    // 🌟 2. รอให้รูปโหลดเสร็จ 100% ก่อน (ป้องกันรูปแหว่ง/รูปไม่มา)
    if (imageRef.current && !imageRef.current.complete) {
      await new Promise((resolve) => {
        imageRef.current!.onload = resolve;
        imageRef.current!.onerror = resolve; // กันค้างถ้ารูปโหลดไม่ขึ้น
      });
    }

    try {
      setIsSaving(true)
      
      // 🌟 3. เคลียร์ Render Queue ให้ Browser ได้วาดรูปใหม่ลงจอจริงๆ ก่อนแคปเจอร์
      await new Promise((resolve) => requestAnimationFrame(resolve));
      await new Promise((resolve) => setTimeout(resolve, 50));

      const dataUrl = await toPng(bannerRef.current, {
        cacheBust: true, // ขอบังคับ fetch CSS/Fonts ใหม่
        pixelRatio: 2,
        style: {
          transform: "scale(1)",
        },
        skipAutoScale: true, // เลี่ยงปัญหาสเกลเพี้ยนในบางหน้าจอ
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

  // Helper สำหรับดึงตัวอักษรแรก กรณีไม่มีรูป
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
        <div className="bg-gradient-to-b from-pink-300 via-pink-100 to-pink-50 dark:from-pink-900 dark:via-pink-950 dark:to-background p-8 rounded-3xl border-2 border-pink-300 dark:border-pink-500/30 relative overflow-hidden">

          {/* ของตกแต่งพื้นหลังแบนเนอร์ */}
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-pink-400/30 rounded-full blur-2xl"></div>
          <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-rose-300/40 rounded-full blur-2xl"></div>

          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", bounce: 0.5 }}
            className="relative mx-auto w-32 h-32 mb-6 z-10"
          >
            {avatar ? (
              <img
                ref={imageRef}
                key={avatar} // 🌟 4. Force remount เสมอเมื่อ avatar URL เปลี่ยน
                src={`${avatar}${avatar.includes('?') ? '&' : '?'}t=${new Date().getTime()}`} // 🌟 5. ใส่ Timestamp กัน Browser Cache รูปเก่า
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

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="relative z-10"
          >
            <p className="text-sm font-bold text-pink-700 dark:text-pink-400 uppercase tracking-widest mb-2">
              ขอบคุณผู้มีบุญวาสนา
             <br />
              [มนาปทายี ลภเต มนาปํ]
              <br />
              [ผู้ให้สิ่งที่ชอบใจ ย่อมได้สิ่งที่ชอบใจ]
            </p>
            <h1 className="text-3xl font-extrabold text-slate-800 dark:text-white mb-2 leading-tight">
              คุณ {name}
            </h1>
            
            <div className="inline-block bg-emerald-50 dark:bg-emerald-950/40 px-6 py-2 rounded-2xl mt-1 border border-emerald-100 dark:border-emerald-800 shadow-sm">
              <p className="text-sm font-medium text-emerald-800 dark:text-emerald-200">
                ยอดสนับสนุน <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 ml-1">฿{amount}</span>
              </p>
            </div>
          </motion.div>

          {/* Watermark */}
          <div className="mt-8 pt-4 border-t border-pink-400/60 dark:border-pink-900/50">
            <p className="text-[10px] font-bold text-pink-600 dark:text-pink-400 uppercase tracking-widest">
              WWW.FOODFANN.COM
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