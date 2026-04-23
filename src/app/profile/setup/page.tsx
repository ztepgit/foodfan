// src/app/profile/setup/page.tsx
"use client"

import { useState, Suspense, useCallback, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation" 
import { motion } from "framer-motion"
import { updateProfile } from "@/src/app/actions/profile"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/src/components/ui/card"
import { Label } from "@/src/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Loader2, Check, UserCircle, Upload, X } from "lucide-react"
import { cn } from "@/lib/utils"
import Cropper from "react-easy-crop"
import imageCompression from 'browser-image-compression'

// สร้าง Supabase Client ฝั่ง Browser เพื่อใช้อัปโหลดไฟล์และดึงข้อมูล
import { createBrowserClient } from "@supabase/ssr"

const DEFAULT_AVATARS = [
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Felix",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Aneka",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Buddy",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Cookie",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Jasper",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Milo",
]

function ProfileSetupForm() {
  const [name, setName] = useState("")
  const [selectedAvatar, setSelectedAvatar] = useState(DEFAULT_AVATARS[0])
  const [isLoading, setIsLoading] = useState(false)
  const [isFetchingProfile, setIsFetchingProfile] = useState(true) // 🌟 State เช็คการดึงข้อมูล
  const { toast } = useToast()
  const router = useRouter()
  const searchParams = useSearchParams()
  const nextRoute = searchParams.get('next')

  // 🌟 State สำหรับระบบ Crop รูป
  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null)
  const [finalAvatarFile, setFinalAvatarFile] = useState<File | null>(null)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  // 🌟 ดึงข้อมูลโปรไฟล์เก่าเมื่อโหลดหน้า
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          const { data } = await supabase
            .from('users')
            .select('name, avatar_url')
            .eq('id', user.id)
            .single()

          if (data) {
            // ดึงชื่อเก่ามาใส่
            if (data.name) setName(data.name)
            // ถ้าเคยมีรูปโปรไฟล์ ให้เลือกรูปนั้นไว้
            if (data.avatar_url) setSelectedAvatar(data.avatar_url)
          }
        }
      } catch (error) {
        console.error("Error fetching profile:", error)
      } finally {
        setIsFetchingProfile(false) // โหลดเสร็จแล้ว
      }
    }
    
    fetchProfile()
  }, [supabase])


  // 🌟 1. รับไฟล์จากการเลือกของ User
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // ตรวจสอบขนาดไฟล์ (ตัวอย่าง: ไม่เกิน 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "ไฟล์ใหญ่เกินไป", description: "กรุณาเลือกรูปขนาดไม่เกิน 5MB", variant: "destructive" })
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      setImageSrc(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  // 🌟 2. อัปเดตพิกัดการ Crop
  const onCropComplete = useCallback((_: any, croppedPixels: any) => {
    setCroppedAreaPixels(croppedPixels)
  }, [])

  // 🌟 3. สร้างรูปที่ Crop แล้ว + แปลงเป็น WebP + ย่อขนาด
  const createCroppedImage = async () => {
    if (!imageSrc || !croppedAreaPixels) return

    try {
      const image = new Image()
      image.src = imageSrc
      await new Promise((resolve) => { image.onload = resolve })

      const canvas = document.createElement("canvas")
      const ctx = canvas.getContext("2d")!
      const size = 256 // Resize เป็น 256x256

      canvas.width = size
      canvas.height = size

      ctx.drawImage(
        image,
        croppedAreaPixels.x,
        croppedAreaPixels.y,
        croppedAreaPixels.width,
        croppedAreaPixels.height,
        0,
        0,
        size,
        size
      )

      return new Promise<void>((resolve, reject) => {
        canvas.toBlob(
          async (blob) => {
            if (!blob) {
              reject(new Error("Canvas is empty"))
              return
            }

            // แปลง Blob เป็น File (ตั้งชื่อเริ่มต้นเป็น .webp)
            let file = new File([blob], "avatar.webp", { type: "image/webp" })

            // บีบอัดไฟล์อีกชั้นด้วย browser-image-compression (ถ้าต้องการให้เล็กสุดๆ)
            const options = {
              maxSizeMB: 0.1, // ไม่เกิน 100KB
              maxWidthOrHeight: 256,
              useWebWorker: true,
              fileType: "image/webp" as string // บังคับ WebP
            }
            
            try {
               const compressedBlob = await imageCompression(file, options)
               file = new File([compressedBlob], "avatar.webp", { type: "image/webp" })
            } catch (compressErr) {
               console.warn("Compression failed, using uncompressed blob", compressErr)
            }

            setFinalAvatarFile(file)
            setSelectedAvatar(URL.createObjectURL(file))
            setImageSrc(null) // ปิด Modal
            resolve()
          },
          "image/webp",
          0.9 // Quality
        )
      })
    } catch (error) {
      console.error("Error creating cropped image", error)
      toast({ title: "เกิดข้อผิดพลาดในการตัดรูป", variant: "destructive" })
    }
  }

  // 🌟 4. Handle Submit หลัก
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast({ title: "กรุณากรอกชื่อของคุณ", variant: "destructive" })
      return
    }

    setIsLoading(true)
    
    let avatarUrl = selectedAvatar

    // 🌟 5. ถ้ามีการอัปโหลดไฟล์ใหม่ ให้โยนขึ้น Supabase Storage ก่อน
    if (finalAvatarFile) {
      const fileName = `avatar-${Date.now()}.webp`
      
      // อัปโหลดไฟล์ไปที่ Bucket ชื่อ 'avatars' (ต้องสร้าง Bucket นี้ใน Supabase ก่อน และตั้งเป็น Public)
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(fileName, finalAvatarFile, {
          cacheControl: '3600',
          upsert: false
        })

      if (uploadError) {
        setIsLoading(false)
        toast({ title: "อัปโหลดรูปไม่สำเร็จ", description: uploadError.message, variant: "destructive" })
        return
      }

      // ดึง Public URL กลับมา
      const { data: publicUrlData } = supabase.storage
        .from("avatars")
        .getPublicUrl(fileName)
        
      avatarUrl = publicUrlData.publicUrl
    }

    // 🌟 6. ส่งข้อมูลไปอัปเดต Profile
    const formData = new FormData()
    formData.append("name", name.trim())
    formData.append("avatar_url", avatarUrl) // ใช้ key ให้ตรงกับ Server Action

    const result = await updateProfile(formData)

    if (result.success) {
      toast({ title: "🎉 สำเร็จ!", description: "ตั้งค่าโปรไฟล์ของคุณสำเร็จแล้ว" })
      router.replace(nextRoute || "/") 
    } else {
      toast({ 
        title: "❌ เกิดข้อผิดพลาด", 
        description: result.error || "ไม่สามารถบันทึกข้อมูลได้", 
        variant: "destructive" 
      })
      setIsLoading(false)
    }
  }

  // 🌟 ระหว่างดึงข้อมูลเก่า ให้แสดง Loading
  if (isFetchingProfile) {
    return (
      <div className="flex flex-col items-center justify-center space-y-4">
         <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
         <p className="text-sm text-muted-foreground animate-pulse">กำลังเตรียมโปรไฟล์ของคุณ...</p>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-lg relative" // เพิ่ม relative
    >
      {/* 🌟 Modal สำหรับ Crop รูป (แสดงทับเมื่อมีการเลือกรูป) */}
      {imageSrc && (
        <div className="absolute inset-0 z-50 bg-background/95 backdrop-blur-sm rounded-xl flex flex-col items-center justify-center p-4">
          <div className="relative h-64 w-full bg-black rounded-lg overflow-hidden mb-4">
            <Cropper
              image={imageSrc}
              crop={crop}
              zoom={zoom}
              aspect={1} // บังคับสี่เหลี่ยมจัตุรัส
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onCropComplete}
            />
          </div>
          <div className="flex gap-2 w-full">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setImageSrc(null)
                // Reset input file (optional)
              }}
              className="flex-1"
            >
              ยกเลิก
            </Button>
            <Button
              type="button"
              onClick={createCroppedImage}
              className="flex-1 bg-orange-500 hover:bg-orange-600 text-white"
            >
              <Check className="mr-2 h-4 w-4" /> ยืนยันการตัดรูป
            </Button>
          </div>
        </div>
      )}

      <Card className="shadow-2xl border-border/60">
        <div className="h-2 w-full bg-gradient-to-r from-orange-400 via-red-500 to-yellow-500 rounded-t-xl"></div>
        
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-3xl font-extrabold tracking-tight">ตั้งค่าโปรไฟล์</CardTitle>
          <CardDescription className="text-base">
            {nextRoute === '/donate' 
               ? "เตรียมความพร้อมก่อนนำชื่อขึ้นจอ Hall of Fame!"
               : "อีกขั้นตอนเดียว! บอกให้เพื่อนๆ รู้ว่าคุณคือใคร"}
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-8 px-6 sm:px-10">
            {/* ส่วนเลือก/อัปโหลด Avatar */}
            <div className="space-y-4">
              <Label className="text-base font-semibold block text-center">เลือกหรืออัปโหลดรูปประจำตัว</Label>
              
              {/* 🌟 ปุ่ม Upload */}
              <div className="flex justify-center mb-4">
                <Label
                  htmlFor="avatar-upload"
                  className="cursor-pointer flex items-center justify-center gap-2 bg-orange-100 hover:bg-orange-200 text-orange-700 px-4 py-2 rounded-full font-medium transition-colors border border-orange-200"
                >
                  <Upload className="h-4 w-4" /> อัปโหลดรูปภาพของคุณ
                  <input
                    id="avatar-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                    disabled={isLoading}
                  />
                </Label>
              </div>

              <div className="flex flex-wrap justify-center gap-4">
                {/* 🌟 ถ้ามีการครอบรูปเสร็จแล้ว ให้โชว์เป็นตัวเลือกแรกและถูกเลือกไว้ */}
                {finalAvatarFile && (
                   <button
                    type="button"
                    onClick={() => setSelectedAvatar(URL.createObjectURL(finalAvatarFile))}
                    className={cn(
                      "relative group h-16 w-16 sm:h-20 sm:w-20 rounded-full overflow-hidden border-4 transition-all hover:scale-110 active:scale-95 bg-muted",
                      selectedAvatar === URL.createObjectURL(finalAvatarFile)
                        ? "border-orange-500 ring-4 ring-orange-500/20" 
                        : "border-transparent hover:border-muted-foreground/30"
                    )}
                  >
                    <img src={URL.createObjectURL(finalAvatarFile)} alt="Your Uploaded Avatar" className="h-full w-full object-cover" />
                    {selectedAvatar === URL.createObjectURL(finalAvatarFile) && (
                      <div className="absolute inset-0 bg-orange-500/10 flex items-center justify-center">
                        <div className="bg-orange-500 text-white rounded-full p-0.5 shadow-sm">
                          <Check className="h-4 w-4" />
                        </div>
                      </div>
                    )}
                     <div 
                        className="absolute top-0 right-0 bg-red-500 text-white rounded-full p-0.5 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFinalAvatarFile(null);
                          setSelectedAvatar(DEFAULT_AVATARS[0]);
                        }}
                      >
                       <X className="h-3 w-3"/>
                     </div>
                  </button>
                )}

                {DEFAULT_AVATARS.map((url) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setSelectedAvatar(url)}
                    className={cn(
                      "relative group h-16 w-16 sm:h-20 sm:w-20 rounded-full overflow-hidden border-4 transition-all hover:scale-110 active:scale-95 bg-muted",
                      selectedAvatar === url 
                        ? "border-orange-500 ring-4 ring-orange-500/20" 
                        : "border-transparent hover:border-muted-foreground/30"
                    )}
                  >
                    <img src={url} alt="Avatar option" className="h-full w-full object-cover" />
                    {selectedAvatar === url && (
                      <div className="absolute inset-0 bg-orange-500/10 flex items-center justify-center">
                        <div className="bg-orange-500 text-white rounded-full p-0.5 shadow-sm">
                          <Check className="h-4 w-4" />
                        </div>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <Label htmlFor="name" className="text-base font-semibold flex items-center gap-2">
                <UserCircle className="h-5 w-5 text-orange-500" />
                ชื่อที่ใช้แสดง (Display Name) <span className="text-red-500">*</span> {/* 🌟 ทำเป็น required */}
              </Label>
              <Input
                id="name"
                placeholder="เช่น พี่ปิ๊กสายกิน"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-12 text-lg px-4 focus-visible:ring-orange-500"
                maxLength={30}
                disabled={isLoading}
                autoComplete="off"
                required // 🌟 บังคับกรอก
              />
              <p className="text-xs text-muted-foreground text-right">สูงสุด 30 ตัวอักษร</p>
            </div>
          </CardContent>

          <CardFooter className="px-6 sm:px-10 pb-10 pt-4">
            <Button 
              type="submit" 
              className="w-full h-14 text-lg font-bold bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 shadow-lg transition-all"
              disabled={isLoading || isFetchingProfile}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  กำลังบันทึก...
                </>
              ) : (
                nextRoute === '/donate' ? "บันทึกข้อมูลแล้วไปเปย์กันเลย!" : "เริ่มออกเดินทางหาของอร่อย!"
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </motion.div>
  )
}

export default function ProfileSetupPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Suspense fallback={<Loader2 className="h-10 w-10 animate-spin text-orange-500" />}>
        <ProfileSetupForm />
      </Suspense>
    </div>
  )
}