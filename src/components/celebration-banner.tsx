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
  avatar: string
  onClose: () => void
}

export function CelebrationBanner({ name, amount, avatar, onClose }: CelebrationBannerProps) {
  const bannerRef = useRef<HTMLDivElement>(null)
  const [isSaving, setIsSaving] = useState(false)
  const { toast } = useToast()

  // ฟังก์ชันสำหรับแคปเจอร์หน้าจอและดาวน์โหลด
  const handleSaveImage = async () => {
    if (!bannerRef.current) return

    try {
      setIsSaving(true)
      
      // ใช้ toPng แปลง DOM element เป็นรูปภาพ
      // ตั้งค่า cacheBust เพื่อป้องกันปัญหาภาพไม่โหลด และกำหนด pixelRatio ให้ภาพคมชัดขึ้น
      const dataUrl = await toPng(bannerRef.current, { 
        cacheBust: true,
        pixelRatio: 2, 
        style: {
          transform: "scale(1)", // ป้องกันการเบี้ยวเวลาสเกล
        }
      })

      // สร้าง Tag <a> จำลองเพื่อสั่งดาวน์โหลดไฟล์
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

  return (
    <div className="w-full max-w-sm mx-auto text-center space-y-6">
      
      {/* 🌟 พื้นที่สำหรับแคปเจอร์รูปภาพ (Ref ชี้มาที่นี่) */}
      <div 
        ref={bannerRef}
        // กำหนดพื้นหลังสีขาวล้วนกันเหนียวเวลาแปลงเป็นรูป จะได้ไม่มีพื้นหลังใสที่ขอบ
        className="bg-white p-2 rounded-[2rem] shadow-2xl" 
      >
        <div className="bg-gradient-to-b from-orange-50 to-white dark:from-orange-950 dark:to-background p-8 rounded-3xl border-2 border-orange-200 dark:border-orange-500/20 relative overflow-hidden">
          
          {/* ของตกแต่งพื้นหลังแบนเนอร์ */}
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-orange-400/20 rounded-full blur-2xl"></div>
          <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-red-400/20 rounded-full blur-2xl"></div>

          <motion.div 
            initial={{ scale: 0 }} 
            animate={{ scale: 1 }} 
            transition={{ delay: 0.2, type: "spring", bounce: 0.5 }}
            className="relative mx-auto w-32 h-32 mb-6 z-10"
          >
            {/* crossOrigin="anonymous" สำคัญมาก! ป้องกันปัญหา CORS เวลาดึงรูปจากเว็บอื่นมาทำ html-to-image */}
            <img 
              src={avatar} 
              alt="Donator Avatar" 
              crossOrigin="anonymous"
              className="w-full h-full object-cover rounded-full border-4 border-white shadow-[0_0_20px_rgba(249,115,22,0.4)] bg-orange-100"
            />
            <div className="absolute -bottom-2 -right-2 bg-gradient-to-br from-yellow-400 to-orange-500 text-white p-2.5 rounded-full shadow-lg border-2 border-white">
              <Heart className="w-5 h-5 fill-white" />
            </div>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="relative z-10"
          >
            <p className="text-sm font-bold text-orange-600 uppercase tracking-widest mb-2">
              ขอบคุณผู้สนับสนุนใจดี
              <br/>
              [มนาปทายี ลภเต มนาปํ]
              <br/>
              [ผู้ให้สิ่งที่ชอบใจ ย่อมได้สิ่งที่ชอบใจ]
            </p>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white mb-2 leading-tight">
              คุณ {name}
            </h1>
            <div className="inline-block bg-orange-100 dark:bg-orange-900/50 px-4 py-2 rounded-2xl mt-1">
              <p className="text-sm font-medium text-orange-800 dark:text-orange-200">
                ยอดสนับสนุน <span className="text-xl font-bold text-green-600 dark:text-green-400 ml-1">฿{amount}</span>
              </p>
            </div>
          </motion.div>

          {/* โลโก้ลายนิ้วน้ำ Foodfann (Watermark) */}
          <div className="mt-8 pt-4 border-t border-orange-200 dark:border-orange-800/50">
             <p className="text-[10px] font-bold text-orange-400/60 uppercase tracking-widest">
               Powered by Foodfann
             </p>
          </div>
        </div>
      </div>

      {/* 🌟 พื้นที่ปุ่มกด (ส่วนนี้จะไม่ถูกถ่ายรูปลงไปด้วย) */}
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        transition={{ delay: 0.8 }} 
        className="space-y-3 px-2"
      >
        <Button 
          onClick={handleSaveImage}
          disabled={isSaving}
          className="w-full h-14 text-lg font-bold shadow-lg bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white transition-all hover:scale-[1.02] active:scale-[0.98]"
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
          className="w-full h-12 text-muted-foreground hover:text-foreground font-medium"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> กลับไปสุ่มอาหารต่อ
        </Button>
      </motion.div>

    </div>
  )
}