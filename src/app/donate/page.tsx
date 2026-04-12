// src/app/donate/page.tsx
"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/src/components/ui/card"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Label } from "@/src/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { QrCode, Upload, Loader2, Heart, CheckCircle2 } from "lucide-react"
import { verifyAndSaveDonation } from "@/src/app/actions/donations"

export default function DonatePage() {
  const [amount, setAmount] = useState<string>("50")
  const [isVerifying, setIsVerifying] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const { toast } = useToast()

  const handleMockVerify = async () => {
    if (!amount || isNaN(Number(amount))) {
      toast({ title: "กรุณาระบุจำนวนเงิน", variant: "destructive" })
      return
    }

    setIsVerifying(true)
    // ในขั้นตอนนี้เรา Mock ชื่อผู้ใช้เป็น 'Anonymous' หรือจะดึงจาก User Profile ก็ได้
    const result = await verifyAndSaveDonation("ผู้สนับสนุนใจดี", Number(amount))

    if (result.success) {
      setIsSuccess(true)
      toast({ title: "ขอบคุณสำหรับการสนับสนุน!", description: "ระบบได้รับข้อมูลเรียบร้อยแล้ว" })
      // TODO: พาไปหน้า Celebration Banner
    } else {
      toast({ title: "เกิดข้อผิดพลาด", description: result.error, variant: "destructive" })
      setIsVerifying(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md">
        <Card className="border-border/60 shadow-2xl overflow-hidden">
          <div className="h-2 w-full bg-gradient-to-r from-orange-400 via-red-500 to-yellow-500" />
          
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold flex items-center justify-center gap-2">
              <Heart className="text-red-500 fill-red-500" /> สนับสนุน Foodfann
            </CardTitle>
            <CardDescription>ค่ากาแฟเล็กๆ น้อยๆ ช่วยให้ Dev มีแรงสุ่มของอร่อยต่อไป</CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* ส่วนเลือกจำนวนเงิน */}
            <div className="grid grid-cols-3 gap-2">
              {["20", "50", "100"].map((v) => (
                <Button key={v} variant={amount === v ? "default" : "outline"} onClick={() => setAmount(v)} className="font-bold">
                  ฿{v}
                </Button>
              ))}
            </div>

            {/* ส่วน QR Code (Mock) */}
            <div className="bg-white p-6 rounded-2xl flex flex-col items-center border-2 border-dashed border-muted">
               <div className="w-48 h-48 bg-slate-100 flex items-center justify-center rounded-lg relative overflow-hidden">
                  <QrCode className="w-32 h-32 text-slate-300" />
                  <div className="absolute inset-0 flex items-center justify-center bg-white/40 backdrop-blur-[1px]">
                     <span className="text-xs font-bold text-slate-600 bg-white px-2 py-1 rounded shadow">PROMPTPAY Mockup</span>
                  </div>
               </div>
               <p className="mt-4 text-xs font-semibold text-muted-foreground uppercase tracking-widest">Scan to Pay ฿{amount}</p>
            </div>

            {/* ส่วนอัปโหลดสลิป (Mock UI) */}
            <div className="space-y-2">
              <Label className="font-semibold">อัปโหลดสลิปเพื่อยืนยัน</Label>
              <div className="relative group cursor-pointer">
                <Input type="file" className="hidden" id="slip-upload" />
                <label htmlFor="slip-upload" className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed rounded-xl hover:bg-muted/50 transition-colors cursor-pointer">
                  <Upload className="w-6 h-6 text-muted-foreground mb-2" />
                  <span className="text-sm text-muted-foreground">เลือกไฟล์รูปภาพสลิป</span>
                </label>
              </div>
            </div>

            <Button 
              className="w-full h-12 bg-orange-500 hover:bg-orange-600 font-bold text-lg" 
              onClick={handleMockVerify}
              disabled={isVerifying || isSuccess}
            >
              {isVerifying ? <><Loader2 className="mr-2 animate-spin" /> กำลังตรวจสอบ...</> : isSuccess ? "ตรวจสอบสำเร็จ!" : "ยืนยันการโอนเงิน"}
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}