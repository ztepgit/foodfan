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
import { Loader2, Check, UserCircle, Upload, ArrowLeft } from "lucide-react"
import { cn } from "@/lib/utils"
import Cropper from "react-easy-crop"
import imageCompression from 'browser-image-compression'
import { EmojiSelector } from "@/src/components/emoji-selector"
import { createBrowserClient } from "@supabase/ssr"
import { useEmojiSystem } from "@/src/hooks/use-emoji"
import { useI18n } from "@/src/i18n/context" // 🌟 นำเข้า useI18n

const DEFAULT_AVATARS = [
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Aneka",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Felix",
  "https://api.dicebear.com/9.x/adventurer/svg?seed=Oliver",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Milo",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Jasper",
  "https://api.dicebear.com/9.x/adventurer/svg?seed=Jocelyn",
  "https://api.dicebear.com/9.x/adventurer/svg?seed=Mason",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Jameson",
  "https://api.dicebear.com/9.x/adventurer/svg?seed=Andrea",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Cookie",
  "https://api.dicebear.com/9.x/adventurer/svg?seed=Annabelle",
  "https://api.dicebear.com/9.x/adventurer/svg?seed=Jude"
]

function ProfileSetupForm() {
  const { t } = useI18n() // 🌟 เรียกใช้ t function
  const { stats, isLoading: isEmojiLoading, updateEmoji, isUpdating: isEmojiUpdating } = useEmojiSystem()

  const [name, setName] = useState("")
  const [originalName, setOriginalName] = useState("")
  const [selectedAvatar, setSelectedAvatar] = useState(DEFAULT_AVATARS[0])
  const [originalAvatar, setOriginalAvatar] = useState(DEFAULT_AVATARS[0])
  const [selectedEmoji, setSelectedEmoji] = useState<string | null>(null)

  const [isLoading, setIsLoading] = useState(false)
  const [isFetchingProfile, setIsFetchingProfile] = useState(true)
  const [initialEmojiLoaded, setInitialEmojiLoaded] = useState(false)
  const { toast } = useToast()
  const router = useRouter()
  const searchParams = useSearchParams()
  const nextRoute = searchParams.get('next')

  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null)
  const [finalAvatarFile, setFinalAvatarFile] = useState<File | null>(null)
  const [customAvatarUrl, setCustomAvatarUrl] = useState<string | null>(null)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          const { data } = await supabase.from('users').select('name, avatar_url').eq('id', user.id).single()
          if (data) {
            if (data.name) { setName(data.name); setOriginalName(data.name); }
            if (data.avatar_url) { setSelectedAvatar(data.avatar_url); setOriginalAvatar(data.avatar_url); }
          }
        }
      } catch (error) {
        console.error("Error fetching profile:", error)
      } finally {
        setIsFetchingProfile(false)
      }
    }
    fetchProfile()
  }, [supabase])

  useEffect(() => {
    if (stats && !initialEmojiLoaded) {
      setSelectedEmoji(stats.currentEmoji);
      setInitialEmojiLoaded(true);
    }
  }, [stats, initialEmojiLoaded]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: t("profile.fileTooLarge"), description: t("profile.fileSizeLimit"), variant: "destructive" })
      return
    }
    const reader = new FileReader()
    reader.onload = () => setImageSrc(reader.result as string)
    reader.readAsDataURL(file)
  }

  const onCropComplete = useCallback((_: any, croppedPixels: any) => setCroppedAreaPixels(croppedPixels), [])

  const createCroppedImage = async () => {
    if (!imageSrc || !croppedAreaPixels) return
    try {
      const image = new Image()
      image.src = imageSrc
      await new Promise((resolve) => { image.onload = resolve })
      const canvas = document.createElement("canvas")
      const ctx = canvas.getContext("2d")!
      const size = 256
      canvas.width = size
      canvas.height = size
      ctx.drawImage(image, croppedAreaPixels.x, croppedAreaPixels.y, croppedAreaPixels.width, croppedAreaPixels.height, 0, 0, size, size)

      return new Promise<void>((resolve, reject) => {
        canvas.toBlob(async (blob) => {
          if (!blob) return reject(new Error("Canvas is empty"))
          let file = new File([blob], "avatar.webp", { type: "image/webp" })
          const options = { maxSizeMB: 0.1, maxWidthOrHeight: 256, useWebWorker: true, fileType: "image/webp" }
          try {
            const compressedBlob = await imageCompression(file, options)
            file = new File([compressedBlob], "avatar.webp", { type: "image/webp" })
          } catch (e) { }
          setFinalAvatarFile(file)
          const newUrl = URL.createObjectURL(file)
          setCustomAvatarUrl(newUrl)
          setSelectedAvatar(newUrl)
          setImageSrc(null)
          resolve()
        }, "image/webp", 0.9)
      })
    } catch (error) {
      toast({ title: t("profile.cropError"), variant: "destructive" })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast({ title: t("profile.nameRequired"), variant: "destructive" })
      return
    }

    setIsLoading(true)
    let avatarUrl = selectedAvatar

    if (finalAvatarFile && selectedAvatar === customAvatarUrl) {
      const fileName = `avatar-${Date.now()}.webp`
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("avatars").upload(fileName, finalAvatarFile, { cacheControl: '3600', upsert: false })
      if (uploadError) {
        setIsLoading(false)
        toast({ title: t("profile.uploadError"), description: uploadError.message, variant: "destructive" })
        return
      }
      const { data: publicUrlData } = supabase.storage.from("avatars").getPublicUrl(fileName)
      avatarUrl = publicUrlData.publicUrl
    }

    const formData = new FormData()
    formData.append("name", name.trim())
    formData.append("avatar_url", avatarUrl)

    // 🌟 Run together
    const profilePromise = updateProfile(formData);
    const emojiPromise = (stats && selectedEmoji !== stats.currentEmoji)
      ? updateEmoji(selectedEmoji).catch(console.error)
      : Promise.resolve();

    const [profileResult] = await Promise.all([profilePromise, emojiPromise]);

    if (profileResult && profileResult.success) {
      toast({ title: t("profile.saveSuccessTitle"), description: t("profile.saveSuccessDesc") })
      router.replace(nextRoute || "/")
    } else {
      toast({ title: t("profile.saveErrorTitle"), description: profileResult?.error || t("profile.saveErrorDesc"), variant: "destructive" })
      setIsLoading(false)
    }
  }

  const hasChanged =
    name.trim() !== originalName ||
    selectedAvatar !== originalAvatar ||
    (stats && selectedEmoji !== stats.currentEmoji);

  const isAnyUpdating = isLoading || isEmojiUpdating;
  const isReady = !isFetchingProfile && !isEmojiLoading;

  if (!isReady) {
    return (
      <div className="flex flex-col items-center justify-center space-y-4 min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
        <p className="text-sm text-muted-foreground animate-pulse">{t("profile.preparing")}</p>
      </div>
    )
  }

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col pt-6 pb-12">
      {/* 🌟 ปุ่มย้อนกลับ แบบคลีนๆ */}
      <div className="mb-4">
        <button type="button" onClick={() => router.push('/donate')} className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors" >
          <ArrowLeft className="w-4 h-4" /> {t("profile.backToDonate")}
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full relative"
      >
        {imageSrc && (
          <div className="absolute inset-0 z-50 bg-background/95 backdrop-blur-sm rounded-xl flex flex-col items-center justify-center p-4">
            <div className="relative h-64 w-full bg-black rounded-lg overflow-hidden mb-4">
              <Cropper image={imageSrc} crop={crop} zoom={zoom} aspect={1} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={onCropComplete} />
            </div>
            <div className="flex gap-2 w-full">
              <Button type="button" variant="outline" onClick={() => setImageSrc(null)} className="flex-1">{t("profile.cancel")}</Button>
              <Button type="button" onClick={createCroppedImage} className="flex-1 bg-orange-500 hover:bg-orange-600 text-white"><Check className="mr-2 h-4 w-4" /> {t("profile.confirmCrop")}</Button>
            </div>
          </div>
        )}

        <Card className="shadow-2xl border-border/60">
          <div className="h-2 w-full bg-gradient-to-r from-orange-400 via-red-500 to-yellow-500 rounded-t-xl"></div>

          <CardHeader className="space-y-1 text-center">
            <CardTitle className="text-3xl font-extrabold tracking-tight">{t("profile.title")}</CardTitle>
            <CardDescription className="text-base">
              {nextRoute === '/donate'
                ? t("profile.descDonate")
                : t("profile.descNormal")}
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-8 px-6 sm:px-10">
              <div className="space-y-4">
                <Label className="text-base font-semibold block text-center">{t("profile.chooseAvatar")}</Label>

                <div className="flex flex-col items-center justify-center gap-4 mb-6">
                  <div className="relative h-28 w-28 rounded-full overflow-hidden border-4 border-background shadow-lg ring-2 ring-primary/20 bg-muted flex items-center justify-center">
                    {selectedAvatar ? <img src={selectedAvatar} alt="Current Avatar" className="h-full w-full object-cover" /> : <UserCircle className="h-12 w-12 text-muted-foreground" />}
                  </div>
                  <Label htmlFor="avatar-upload" className="cursor-pointer flex items-center justify-center gap-2 bg-orange-100 hover:bg-orange-200 text-orange-700 px-6 py-2.5 rounded-full font-bold transition-all border border-orange-200">
                    <Upload className="h-4 w-4" /> {t("profile.uploadNew")}
                    <input id="avatar-upload" type="file" accept="image/*" className="hidden" onChange={handleFileChange} disabled={isAnyUpdating} />
                  </Label>
                </div>

                <div className="flex flex-wrap justify-center gap-4">
                  {customAvatarUrl && (
                    <button type="button" onClick={() => setSelectedAvatar(customAvatarUrl)} className={cn("relative group h-14 w-14 sm:h-16 sm:w-16 rounded-full overflow-hidden border-4 transition-all hover:scale-110 active:scale-95 bg-muted", selectedAvatar === customAvatarUrl ? "border-orange-500 ring-4 ring-orange-500/20" : "border-transparent hover:border-muted-foreground/30")}>
                      <img src={customAvatarUrl} alt="Your Uploaded Avatar" className="h-full w-full object-cover" />
                      {selectedAvatar === customAvatarUrl && <div className="absolute inset-0 bg-orange-500/10 flex items-center justify-center"><Check className="h-6 w-6 text-white drop-shadow-md" /></div>}
                    </button>
                  )}
                  {DEFAULT_AVATARS.map((url) => (
                    <button key={url} type="button" onClick={() => setSelectedAvatar(url)} className={cn("relative group h-14 w-14 sm:h-16 sm:w-16 rounded-full overflow-hidden border-4 transition-all hover:scale-110 active:scale-95 bg-muted", selectedAvatar === url ? "border-orange-500 ring-4 ring-orange-500/20" : "border-transparent hover:border-muted-foreground/30")}>
                      <img src={url} alt="Avatar option" className="h-full w-full object-cover" />
                      {selectedAvatar === url && <div className="absolute inset-0 bg-orange-500/10 flex items-center justify-center"><Check className="h-6 w-6 text-white" /></div>}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <Label htmlFor="name" className="text-base font-semibold flex items-center gap-2">
                  <UserCircle className="h-5 w-5 text-orange-500" />
                  {t("profile.displayNameLabel")} <span className="text-red-500">*</span>
                </Label>
                <Input id="name" placeholder={t("profile.namePlaceholder")} value={name} onChange={(e) => setName(e.target.value)} className="h-12 text-lg px-4 focus-visible:ring-orange-500" maxLength={30} disabled={isAnyUpdating} autoComplete="off" required />
                <p className="text-xs text-muted-foreground text-right">{t("profile.nameMaxLength")}</p>
              </div>

              <div className="pt-4 border-t border-dashed">
                <EmojiSelector value={selectedEmoji} onChange={setSelectedEmoji} />
              </div>

            </CardContent>

            <CardFooter className="px-6 sm:px-10 pb-10 pt-4">
              <Button type="submit" disabled={!hasChanged || isAnyUpdating} className="w-full h-14 text-lg font-bold bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 shadow-lg transition-all">
                {isAnyUpdating ? <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> {t("profile.saving")}</> : (nextRoute === '/donate' ? t("profile.saveDonateBtn") : t("profile.saveNormalBtn"))}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </motion.div>
    </div>
  )
}

export default function ProfileSetupPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><Loader2 className="h-10 w-10 animate-spin text-orange-500" /></div>}>
        <ProfileSetupForm />
      </Suspense>
    </div>
  )
}