// src/app/profile/setup/page.tsx 
"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation" // 🌟 เพิ่ม useSearchParams
import { motion } from "framer-motion"
import { updateProfile } from "@/src/app/actions/profile"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/src/components/ui/card"
import { Label } from "@/src/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Loader2, Check, UserCircle } from "lucide-react"
import { cn } from "@/lib/utils"

// รายชื่อรูป Avatar สำเร็จรูปสำหรับให้เลือก
const DEFAULT_AVATARS = [
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Felix",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Aneka",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Buddy",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Cookie",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Jasper",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Milo",
]

export default function ProfileSetupPage() {
  const [name, setName] = useState("")
  const [selectedAvatar, setSelectedAvatar] = useState(DEFAULT_AVATARS[0])
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()
  
  const router = useRouter()
  // 🌟 ดึงค่าพารามิเตอร์ next จาก URL
  const searchParams = useSearchParams()
  const nextRoute = searchParams.get('next')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast({ title: "กรุณากรอกชื่อของคุณ", variant: "destructive" })
      return
    }

    setIsLoading(true)
    const formData = new FormData()
    formData.append("name", name)
    formData.append("avatar_url", selectedAvatar)

    const result = await updateProfile(formData)

    if (result.success) {
      toast({ title: "🎉 สำเร็จ!", description: "ตั้งค่าโปรไฟล์ของคุณสำเร็จแล้ว" })
      
      // 🌟 ใช้ Smart Redirect: ถ้ามีค่า next ให้ไปตามค่านั้น ถ้าไม่มีให้ไปหน้าแรก
      if (nextRoute) {
        router.push(nextRoute)
      } else {
        router.push("/") 
      }
      
      // ให้รีเฟรชหน้าเว็บหลัง Redirect เรียบร้อยแล้ว เพื่ออัปเดต Auth Context
      setTimeout(() => {
         router.refresh()
      }, 100)

    } else {
      toast({ 
        title: "❌ เกิดข้อผิดพลาด", 
        description: result.error || "ไม่สามารถบันทึกข้อมูลได้", 
        variant: "destructive" 
      })
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg"
      >
        <Card className="shadow-2xl border-border/60">
          <div className="h-2 w-full bg-gradient-to-r from-orange-400 via-red-500 to-yellow-500 rounded-t-xl"></div>
          
          <CardHeader className="space-y-1 text-center">
            <CardTitle className="text-3xl font-extrabold tracking-tight">ตั้งค่าโปรไฟล์</CardTitle>
            <CardDescription className="text-base">
              {/* เปลี่ยนข้อความให้เข้ากับสถานการณ์ */}
              {nextRoute === '/donate' 
                 ? "เตรียมความพร้อมก่อนนำชื่อขึ้นจอ Hall of Fame!"
                 : "อีกขั้นตอนเดียว! บอกให้เพื่อนๆ รู้ว่าคุณคือใคร"}
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-8 px-6 sm:px-10">
              {/* ส่วนเลือก Avatar */}
              <div className="space-y-4">
                <Label className="text-base font-semibold block text-center">เลือกรูปประจำตัว</Label>
                <div className="flex flex-wrap justify-center gap-4">
                  {DEFAULT_AVATARS.map((url) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => setSelectedAvatar(url)}
                      className={cn(
                        "relative group h-16 w-16 sm:h-20 sm:w-20 rounded-full overflow-hidden border-4 transition-all hover:scale-110 active:scale-95",
                        selectedAvatar === url 
                          ? "border-orange-500 ring-4 ring-orange-500/20" 
                          : "border-transparent hover:border-muted"
                      )}
                    >
                      <img src={url} alt="Avatar option" className="h-full w-full object-cover" />
                      {selectedAvatar === url && (
                        <div className="absolute inset-0 bg-orange-500/10 flex items-center justify-center">
                          <div className="bg-orange-500 text-white rounded-full p-0.5">
                            <Check className="h-4 w-4" />
                          </div>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* ส่วนกรอกชื่อ */}
              <div className="space-y-3">
                <Label htmlFor="name" className="text-base font-semibold flex items-center gap-2">
                  <UserCircle className="h-5 w-5 text-orange-500" />
                  ชื่อที่ใช้แสดง (Display Name)
                </Label>
                <Input
                  id="name"
                  placeholder="เช่น พี่ปิ๊กสายกิน"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-12 text-lg px-4 focus-visible:ring-orange-500"
                  maxLength={30}
                  disabled={isLoading}
                />
                <p className="text-xs text-muted-foreground text-right">สูงสุด 30 ตัวอักษร</p>
              </div>
            </CardContent>

            <CardFooter className="px-6 sm:px-10 pb-10 pt-4">
              <Button 
                type="submit" 
                className="w-full h-14 text-lg font-bold bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 shadow-lg transition-all"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    กำลังบันทึก...
                  </>
                ) : (
                  // เปลี่ยนปุ่มให้เข้ากับสถานการณ์
                  nextRoute === '/donate' ? "บันทึกข้อมูลแล้วไปเปย์กันเลย!" : "เริ่มออกเดินทางหาของอร่อย!"
                )}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </motion.div>
    </div>
  )
}