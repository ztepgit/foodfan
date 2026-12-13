// src/app/profile/page.tsx
"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { updateProfile } from "@/src/app/actions/profile";
import { getMyExtendedProfile } from "@/src/app/actions/public-profile";
import { ExtendedProfileFields } from "@/src/components/profile/extended-profile-fields";
import { ShareProfileQrDialog } from "@/src/components/profile/share-profile-qr-dialog";
import {
  normalizeFoodfanIdForSaveComparison,
  validateAndNormalizeFoodfanIdForSave,
  validateProfileBio,
  validateSocialUrl,
} from "@/lib/validations/foodfan-id";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { Label } from "@/src/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/src/providers/auth-provider";
import { useEmojiSystem } from "@/hooks/use-emoji";
import {
  Loader2,
  Check,
  UserCircle,
  Upload,
  ArrowLeft,
  Home,
  Heart,
  LogOut,
  Sparkles,
  CheckCircle2,
  QrCode,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Cropper from "react-easy-crop";
import imageCompression from "browser-image-compression";
import { EmojiSelector } from "@/src/components/emoji-selector";
import { createBrowserClient } from "@supabase/ssr";
import { Skeleton } from "@/src/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/src/components/ui/tooltip";

const DEFAULT_AVATARS = [
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Aneka",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Felix",
  "https://api.dicebear.com/9.x/adventurer/svg?seed=Oliver",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Milo",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Jasper",
  "https://api.dicebear.com/9.x/adventurer/svg?seed=Jocelyn",
  "https://api.dicebear.com/9.x/adventurer/svg?seed=Mason",
  "https://api.dicebear.com/9.x/adventurer/svg?seed=Jameson",
  "https://api.dicebear.com/9.x/adventurer/svg?seed=Andrea",
  "https://api.dicebear.com/9.x/adventurer/svg?seed=Cookie",
  "https://api.dicebear.com/9.x/adventurer/svg?seed=Annabelle",
  "https://api.dicebear.com/9.x/adventurer/svg?seed=Jude",
];

export default function ProfilePage() {
  const { user, isLoading: isAuthLoading, signOut } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const {
    stats,
    isLoading: isEmojiLoading,
    updateEmoji,
    isUpdating: isEmojiUpdating,
  } = useEmojiSystem();

  const [name, setName] = useState("");
  const [originalName, setOriginalName] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState(DEFAULT_AVATARS[0]);
  const [originalAvatar, setOriginalAvatar] = useState(DEFAULT_AVATARS[0]);
  const [selectedEmoji, setSelectedEmoji] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isCreatingFoodfanId, setIsCreatingFoodfanId] = useState(false);
  const [isFetchingProfile, setIsFetchingProfile] = useState(true);
  const [initialEmojiLoaded, setInitialEmojiLoaded] = useState(false);

  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isShareQrModalOpen, setIsShareQrModalOpen] = useState(false);

  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [finalAvatarFile, setFinalAvatarFile] = useState<File | null>(null);
  const [customAvatarUrl, setCustomAvatarUrl] = useState<string | null>(null);
  const [currentFoodfanId, setCurrentFoodfanId] = useState<string | null>(null);
  const [foodfanIdChangedAt, setFoodfanIdChangedAt] = useState<string | null>(
    null,
  );
  const [foodfanIdInput, setFoodfanIdInput] = useState("");
  const [foodfanIdError, setFoodfanIdError] = useState<string | null>(null);
  const [bio, setBio] = useState("");
  const [originalBio, setOriginalBio] = useState("");
  const [facebookUrl, setFacebookUrl] = useState("");
  const [originalFacebookUrl, setOriginalFacebookUrl] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [originalInstagramUrl, setOriginalInstagramUrl] = useState("");
  const [tiktokUrl, setTiktokUrl] = useState("");
  const [originalTiktokUrl, setOriginalTiktokUrl] = useState("");
  const [profilePhotos, setProfilePhotos] = useState<string[]>([]);
  const [originalProfilePhotos, setOriginalProfilePhotos] = useState<string[]>(
    [],
  );

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );

  const hasPersistedFoodfanId = Boolean(
    currentFoodfanId && currentFoodfanId.trim().length > 0,
  );

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;
      try {
        const [{ data }, extended] = await Promise.all([
          supabase
            .from("users")
            .select("name, avatar_url")
            .eq("id", user.id)
            .single(),
          getMyExtendedProfile(),
        ]);
        if (data) {
          if (data.name) {
            setName(data.name);
            setOriginalName(data.name);
          }
          if (data.avatar_url) {
            setSelectedAvatar(data.avatar_url);
            setOriginalAvatar(data.avatar_url);
          }
        }
        if (extended) {
          setCurrentFoodfanId(extended.foodfanId);
          setFoodfanIdChangedAt(extended.foodfanIdChangedAt);
          setFoodfanIdInput(extended.foodfanId ?? "");
          setBio(extended.bio);
          setOriginalBio(extended.bio);
          setFacebookUrl(extended.facebookUrl);
          setOriginalFacebookUrl(extended.facebookUrl);
          setInstagramUrl(extended.instagramUrl);
          setOriginalInstagramUrl(extended.instagramUrl);
          setTiktokUrl(extended.tiktokUrl);
          setOriginalTiktokUrl(extended.tiktokUrl);
          setProfilePhotos(extended.photos);
          setOriginalProfilePhotos(extended.photos);
        }
      } catch (error) {
        console.error("Error fetching profile:", error);
      } finally {
        setIsFetchingProfile(false);
      }
    };
    if (!isAuthLoading && user) fetchProfile();
    else if (!isAuthLoading && !user) router.push("/");
  }, [user, isAuthLoading, supabase, router]);

  useEffect(() => {
    if (stats && !initialEmojiLoaded) {
      setSelectedEmoji(stats.currentEmoji);
      setInitialEmojiLoaded(true);
    }
  }, [stats, initialEmojiLoaded]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "ไฟล์ใหญ่เกินไป",
        description: "กรุณาเลือกรูปขนาดไม่เกิน 5MB",
        variant: "destructive",
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImageSrc(reader.result as string);
    reader.readAsDataURL(file);
  };

  const onCropComplete = useCallback(
    (_: any, croppedPixels: any) => setCroppedAreaPixels(croppedPixels),
    [],
  );

  const createCroppedImage = async () => {
    if (!imageSrc || !croppedAreaPixels) return;
    try {
      const image = new Image();
      image.src = imageSrc;
      await new Promise((resolve) => {
        image.onload = resolve;
      });
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d")!;
      const size = 256;
      canvas.width = size;
      canvas.height = size;
      ctx.drawImage(
        image,
        croppedAreaPixels.x,
        croppedAreaPixels.y,
        croppedAreaPixels.width,
        croppedAreaPixels.height,
        0,
        0,
        size,
        size,
      );

      return new Promise<void>((resolve, reject) => {
        canvas.toBlob(
          async (blob) => {
            if (!blob) return reject(new Error("Canvas empty"));
            let file = new File([blob], "avatar.webp", { type: "image/webp" });
            const options = {
              maxSizeMB: 0.1,
              maxWidthOrHeight: 256,
              useWebWorker: true,
            };
            try {
              const compressedBlob = await imageCompression(file, options);
              file = new File([compressedBlob], "avatar.webp", {
                type: "image/webp",
              });
            } catch (e) {}
            setFinalAvatarFile(file);
            const newUrl = URL.createObjectURL(file);
            setCustomAvatarUrl(newUrl);
            setSelectedAvatar(newUrl);
            setImageSrc(null);
            resolve();
          },
          "image/webp",
          0.9,
        );
      });
    } catch (e) {
      toast({ title: "เกิดข้อผิดพลาดในการตัดรูป", variant: "destructive" });
    }
  };

  const handleFoodfanIdInputChange = (value: string) => {
    setFoodfanIdInput(value);
    if (foodfanIdError) {
      setFoodfanIdError(null);
    }
  };

  const isDuplicateFoodfanIdError = (message: string) => {
    return (
      message.includes("ถูกใช้งานแล้ว") ||
      message.includes("มีผู้ใช้งานแล้ว") ||
      message.includes("ซ้ำ") ||
      /duplicate key|unique constraint|already exists|already taken|23505/i.test(
        message,
      )
    );
  };

  // ขั้นตอนที่ 1: สร้าง Foodfan ID แยกจากการบันทึก Public Profile โดยเด็ดขาด
  const handleCreateFoodfanId = async () => {
    if (hasPersistedFoodfanId) return;

    const trimmedFoodfanId = foodfanIdInput.trim();
    if (!trimmedFoodfanId) {
      const msg = "กรุณากรอก Foodfan ID";
      setFoodfanIdError(msg);
      toast({
        title: msg,
        variant: "destructive",
      });
      return;
    }

    const idCheck = validateAndNormalizeFoodfanIdForSave(trimmedFoodfanId);
    if (!idCheck.valid) {
      setFoodfanIdError(idCheck.message);
      toast({
        title: idCheck.message,
        variant: "destructive",
      });
      return;
    }

    setFoodfanIdError(null);
    setIsCreatingFoodfanId(true);
    try {
      const formData = new FormData();
      formData.append("has_extended_profile", "false");
      formData.append("foodfan_id", trimmedFoodfanId);

      const result = await updateProfile(formData);

      if (!result?.success) {
        const errorMessage = result?.error || "";
        const isDuplicateId = isDuplicateFoodfanIdError(errorMessage);
        const duplicateMsg = "ID นี้มีผู้ใช้งานแล้ว กรุณาเปลี่ยน ID";

        setFoodfanIdError(
          isDuplicateId
            ? duplicateMsg
            : errorMessage || "เกิดข้อผิดพลาดในการสร้าง Foodfan ID",
        );

        toast({
          title: isDuplicateId
            ? "ID ซ้ำ กรุณาเปลี่ยน ID"
            : "❌ สร้าง Foodfan ID ไม่สำเร็จ",
          description: isDuplicateId
            ? "Foodfan ID นี้มีผู้ใช้งานแล้ว กรุณาเลือก ID อื่น"
            : errorMessage || "เกิดข้อผิดพลาดในการสร้าง Foodfan ID",
          variant: "destructive",
        });

        return;
      }

      const refreshedExtended = await getMyExtendedProfile();
      const createdId =
        refreshedExtended?.foodfanId ??
        ("foodfanId" in result && typeof result.foodfanId === "string"
          ? result.foodfanId
          : idCheck.normalized);

      setFoodfanIdError(null);
      setCurrentFoodfanId(createdId);
      setFoodfanIdInput(createdId);

      if (refreshedExtended) {
        setFoodfanIdChangedAt(refreshedExtended.foodfanIdChangedAt);
        setBio(refreshedExtended.bio);
        setOriginalBio(refreshedExtended.bio);
        setFacebookUrl(refreshedExtended.facebookUrl);
        setOriginalFacebookUrl(refreshedExtended.facebookUrl);
        setInstagramUrl(refreshedExtended.instagramUrl);
        setOriginalInstagramUrl(refreshedExtended.instagramUrl);
        setTiktokUrl(refreshedExtended.tiktokUrl);
        setOriginalTiktokUrl(refreshedExtended.tiktokUrl);
        setProfilePhotos(refreshedExtended.photos);
        setOriginalProfilePhotos(refreshedExtended.photos);
      }

      toast({
        title: "🎉 สร้าง Foodfan ID สำเร็จ!",
        description: `ปลดล็อกข้อมูลโปรไฟล์สาธารณะสำหรับ @${createdId} เรียบร้อยแล้ว`,
      });
    } catch (error) {
      console.error("Create Foodfan ID error:", error);

      const errorMessage = error instanceof Error ? error.message : "";
      const isDuplicateId = isDuplicateFoodfanIdError(errorMessage);
      const duplicateMsg =
        "ID ซ้ำ กรุณาเปลี่ยน ID — Foodfan ID นี้มีผู้ใช้งานแล้ว กรุณาเลือก ID อื่น";

      setFoodfanIdError(
        isDuplicateId
          ? duplicateMsg
          : errorMessage || "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง",
      );

      toast({
        title: isDuplicateId ? "ID ซ้ำ กรุณาเปลี่ยน ID" : "❌ เกิดข้อผิดพลาด",
        description: isDuplicateId
          ? "Foodfan ID นี้มีผู้ใช้งานแล้ว กรุณาเลือก ID อื่น"
          : errorMessage || "กรุณาลองใหม่อีกครั้ง",
        variant: "destructive",
      });
    } finally {
      setIsCreatingFoodfanId(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const hasPhotosChangedLocal =
      profilePhotos.length !== originalProfilePhotos.length ||
      profilePhotos.some((url, idx) => url !== originalProfilePhotos[idx]);

    const hasExtendedChanges =
      bio.trim() !== originalBio ||
      facebookUrl.trim() !== originalFacebookUrl ||
      instagramUrl.trim() !== originalInstagramUrl ||
      tiktokUrl.trim() !== originalTiktokUrl ||
      hasPhotosChangedLocal;

    const hasBasicProfileChanges =
      name.trim() !== originalName ||
      selectedAvatar !== originalAvatar ||
      Boolean(stats && selectedEmoji !== stats.currentEmoji);

    if (!hasPersistedFoodfanId) {
      if (hasExtendedChanges) {
        toast({
          title:
            "กรุณาสร้าง Foodfan ID ก่อน คุณจึงจะสามารถบันทึก Bio, Social Links และ Gallery ได้",
          variant: "destructive",
        });
        return;
      }

      if (foodfanIdInput.trim().length > 0 && !hasBasicProfileChanges) {
        await handleCreateFoodfanId();
        return;
      }

      if (!name.trim()) {
        toast({ title: "กรุณากรอกชื่อของคุณ", variant: "destructive" });
        return;
      }

      setIsLoading(true);
      let avatarUrl = selectedAvatar;

      if (finalAvatarFile && selectedAvatar === customAvatarUrl) {
        const fileName = `avatar-${Date.now()}.webp`;
        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(fileName, finalAvatarFile, {
            cacheControl: "3600",
            upsert: false,
          });
        if (uploadError) {
          setIsLoading(false);
          toast({
            title: "อัปโหลดรูปไม่สำเร็จ",
            variant: "destructive",
            description: uploadError.message,
          });
          return;
        }
        const { data: publicUrlData } = supabase.storage
          .from("avatars")
          .getPublicUrl(fileName);
        avatarUrl = publicUrlData.publicUrl;
      }

      const basicFormData = new FormData();
      basicFormData.append("name", name.trim());
      basicFormData.append("avatar_url", avatarUrl);
      basicFormData.append("has_extended_profile", "false");

      try {
        const emojiChanged = stats && selectedEmoji !== stats.currentEmoji;
        const [profileSettled, emojiSettled] = await Promise.allSettled([
          updateProfile(basicFormData),
          emojiChanged ? updateEmoji(selectedEmoji) : Promise.resolve(null),
        ]);

        const profileResult =
          profileSettled.status === "fulfilled" ? profileSettled.value : null;
        const profileSucceeded = profileResult?.success === true;
        const emojiSucceeded = emojiSettled.status === "fulfilled";

        if (profileSucceeded) {
          setOriginalName(name.trim());
          setOriginalAvatar(avatarUrl);
          if (selectedAvatar === customAvatarUrl) {
            setSelectedAvatar(avatarUrl);
          }

          if (foodfanIdInput.trim().length > 0) {
            setIsLoading(false);
            await handleCreateFoodfanId();
            return;
          }
        }

        if (profileSucceeded && emojiSucceeded) {
          toast({
            title: "🎉 สำเร็จ!",
            description: "อัปเดตข้อมูลโปรไฟล์เรียบร้อยแล้ว",
          });
          setIsSuccessModalOpen(true);
        } else if (profileSucceeded && !emojiSucceeded) {
          toast({
            title: "บันทึกโปรไฟล์แล้ว แต่บันทึกป้ายไม่สำเร็จ",
            description: "กรุณาลองเปลี่ยนป้ายประจำตัวและบันทึกอีกครั้ง",
            variant: "destructive",
          });
        } else {
          const errorMessage =
            profileSettled.status === "rejected"
              ? profileSettled.reason instanceof Error
                ? profileSettled.reason.message
                : "เกิดข้อผิดพลาดในการบันทึกโปรไฟล์"
              : profileResult?.error || "เกิดข้อผิดพลาดในการบันทึกโปรไฟล์";

          toast({
            title: "❌ บันทึกไม่สำเร็จ",
            description: errorMessage,
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("Basic profile save error:", error);
        toast({
          title: "❌ เกิดข้อผิดพลาด",
          description:
            error instanceof Error ? error.message : "กรุณาลองใหม่อีกครั้ง",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // ขั้นตอนที่ 2: แก้ไข Public Profile (มี currentFoodfanId อยู่ใน Database แล้ว)
    if (!name.trim()) {
      toast({ title: "กรุณากรอกชื่อของคุณ", variant: "destructive" });
      return;
    }

    if (foodfanIdInput.trim().length > 0) {
      const idCheck = validateAndNormalizeFoodfanIdForSave(foodfanIdInput);
      if (!idCheck.valid) {
        setFoodfanIdError(idCheck.message);
        toast({ title: idCheck.message, variant: "destructive" });
        return;
      }
    }

    const bioCheck = validateProfileBio(bio);
    if (!bioCheck.valid) {
      toast({ title: bioCheck.message, variant: "destructive" });
      return;
    }

    const fbCheck = validateSocialUrl(facebookUrl, "facebook");
    if (!fbCheck.valid) {
      toast({ title: fbCheck.message, variant: "destructive" });
      return;
    }

    const igCheck = validateSocialUrl(instagramUrl, "instagram");
    if (!igCheck.valid) {
      toast({ title: igCheck.message, variant: "destructive" });
      return;
    }

    const ttCheck = validateSocialUrl(tiktokUrl, "tiktok");
    if (!ttCheck.valid) {
      toast({ title: ttCheck.message, variant: "destructive" });
      return;
    }

    setIsLoading(true);
    let avatarUrl = selectedAvatar;

    if (finalAvatarFile && selectedAvatar === customAvatarUrl) {
      const fileName = `avatar-${Date.now()}.webp`;
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(fileName, finalAvatarFile, {
          cacheControl: "3600",
          upsert: false,
        });
      if (uploadError) {
        setIsLoading(false);
        toast({
          title: "อัปโหลดรูปไม่สำเร็จ",
          variant: "destructive",
          description: uploadError.message,
        });
        return;
      }
      const { data: publicUrlData } = supabase.storage
        .from("avatars")
        .getPublicUrl(fileName);
      avatarUrl = publicUrlData.publicUrl;
    }

    const formData = new FormData();
    formData.append("name", name.trim());
    formData.append("avatar_url", avatarUrl);
    formData.append("has_extended_profile", "true");
    formData.append(
      "foodfan_id",
      (foodfanIdInput.trim() || currentFoodfanId || "").trim(),
    );
    formData.append("bio", bio.trim());
    formData.append("facebook_url", facebookUrl.trim());
    formData.append("instagram_url", instagramUrl.trim());
    formData.append("tiktok_url", tiktokUrl.trim());
    formData.append("profile_photos", JSON.stringify(profilePhotos));

    try {
      const emojiChanged = stats && selectedEmoji !== stats.currentEmoji;

      const [profileSettled, emojiSettled] = await Promise.allSettled([
        updateProfile(formData),
        emojiChanged ? updateEmoji(selectedEmoji) : Promise.resolve(null),
      ]);

      const profileResult =
        profileSettled.status === "fulfilled" ? profileSettled.value : null;

      const profileSucceeded = profileResult?.success === true;
      const emojiSucceeded = emojiSettled.status === "fulfilled";

      if (profileSucceeded) {
        setFoodfanIdError(null);
        setOriginalName(name.trim());
        setOriginalAvatar(avatarUrl);

        if (selectedAvatar === customAvatarUrl) {
          setSelectedAvatar(avatarUrl);
        }

        try {
          const refreshedExtended = await getMyExtendedProfile();

          if (refreshedExtended) {
            setCurrentFoodfanId(refreshedExtended.foodfanId);
            setFoodfanIdChangedAt(refreshedExtended.foodfanIdChangedAt);
            setFoodfanIdInput(refreshedExtended.foodfanId ?? "");
            setBio(refreshedExtended.bio);
            setOriginalBio(refreshedExtended.bio);
            setFacebookUrl(refreshedExtended.facebookUrl);
            setOriginalFacebookUrl(refreshedExtended.facebookUrl);
            setInstagramUrl(refreshedExtended.instagramUrl);
            setOriginalInstagramUrl(refreshedExtended.instagramUrl);
            setTiktokUrl(refreshedExtended.tiktokUrl);
            setOriginalTiktokUrl(refreshedExtended.tiktokUrl);
            setProfilePhotos(refreshedExtended.photos);
            setOriginalProfilePhotos(refreshedExtended.photos);
          }
        } catch (error) {
          console.error("Error refreshing extended profile:", error);
        }
      }

      if (profileSucceeded && emojiSucceeded) {
        toast({
          title: "🎉 สำเร็จ!",
          description: "อัปเดตข้อมูลโปรไฟล์เรียบร้อยแล้ว",
        });

        setIsSuccessModalOpen(true);
      } else if (profileSucceeded && !emojiSucceeded) {
        toast({
          title: "บันทึกโปรไฟล์แล้ว แต่บันทึกป้ายไม่สำเร็จ",
          description: "กรุณาลองเปลี่ยนป้ายประจำตัวและบันทึกอีกครั้ง",
          variant: "destructive",
        });
      } else {
        const errorMessage =
          profileSettled.status === "rejected"
            ? profileSettled.reason instanceof Error
              ? profileSettled.reason.message
              : "เกิดข้อผิดพลาดในการบันทึกโปรไฟล์"
            : profileResult?.error || "เกิดข้อผิดพลาดในการบันทึกโปรไฟล์";

        const isDuplicateId = isDuplicateFoodfanIdError(errorMessage);
        if (isDuplicateId) {
          setFoodfanIdError(
            "ID ซ้ำ กรุณาเปลี่ยน ID — Foodfan ID นี้มีผู้ใช้งานแล้ว กรุณาเลือก ID อื่น",
          );
        }

        toast({
          title: isDuplicateId
            ? "ID ซ้ำ กรุณาเปลี่ยน ID"
            : "❌ บันทึกไม่สำเร็จ",
          description: isDuplicateId
            ? "Foodfan ID นี้มีผู้ใช้งานแล้ว กรุณาเลือก ID อื่น"
            : errorMessage,
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Profile save error:", error);

      toast({
        title: "❌ เกิดข้อผิดพลาด",
        description:
          error instanceof Error ? error.message : "กรุณาลองใหม่อีกครั้ง",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const normalizedInputId = foodfanIdInput.trim()
    ? normalizeFoodfanIdForSaveComparison(foodfanIdInput)
    : "";
  const hasFoodfanIdChanged = normalizedInputId !== (currentFoodfanId ?? "");
  const hasPhotosChanged =
    profilePhotos.length !== originalProfilePhotos.length ||
    profilePhotos.some((url, idx) => url !== originalProfilePhotos[idx]);

  const hasChanged =
    name.trim() !== originalName ||
    selectedAvatar !== originalAvatar ||
    (stats && selectedEmoji !== stats.currentEmoji) ||
    hasFoodfanIdChanged ||
    (hasPersistedFoodfanId &&
      (bio.trim() !== originalBio ||
        facebookUrl.trim() !== originalFacebookUrl ||
        instagramUrl.trim() !== originalInstagramUrl ||
        tiktokUrl.trim() !== originalTiktokUrl ||
        hasPhotosChanged));

  const isAnyUpdating = isLoading || isEmojiUpdating || isCreatingFoodfanId;
  const isReady = !isFetchingProfile && !isEmojiLoading;

  if (isAuthLoading || !isReady) {
    return (
      <div className="max-w-2xl mx-auto p-6 space-y-6 mt-10">
        <Skeleton className="h-12 w-1/3" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-background pb-20">
      <nav className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border mb-6">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push("/")}
              className="gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">หน้าหลัก</span>
            </Button>
            <div className="w-[1px] h-4 bg-border mx-2 hidden sm:block" />
            <h1 className="font-bold text-lg">จัดการโปรไฟล์</h1>
          </div>
          <div className="flex items-center gap-2">
            {hasPersistedFoodfanId && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsShareQrModalOpen(true)}
                className="gap-1.5 border-orange-200 bg-orange-50/70 text-orange-700 hover:bg-orange-100 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300"
              >
                <QrCode className="w-4 h-4" />
                แชร์ QR
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/donate")}
              className="text-orange-600 border-orange-200 bg-orange-50 hover:bg-orange-100"
            >
              <Heart className="w-4 h-4 mr-1 fill-orange-600" />
              โดเนท
            </Button>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={signOut}
                    className="text-muted-foreground"
                    aria-label="ออกจากระบบ"
                  >
                    <LogOut className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>ออกจากระบบ</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      </nav>

      <div className="max-w-3xl mx-auto px-4 space-y-6">
        <div className="bg-card border border-border p-4 rounded-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 bg-muted rounded-full shrink-0">
              <UserCircle className="w-6 h-6 text-muted-foreground" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                อีเมลของคุณ
              </p>
              <p className="font-semibold truncate">{user?.email}</p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-xs text-muted-foreground">ชื่อปัจจุบัน</p>
            <p className="font-bold text-primary">
              {originalName || "ยังไม่ได้ตั้งชื่อ"}
            </p>
            {hasPersistedFoodfanId && currentFoodfanId ? (
              <div className="mt-1 flex items-center justify-end gap-2">
                <p className="text-xs font-mono text-muted-foreground">
                  @{currentFoodfanId}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsShareQrModalOpen(true)}
                  className="h-7 px-2.5 text-xs gap-1.5 border-orange-200 text-orange-600 hover:bg-orange-50 dark:border-orange-900/60 dark:text-orange-400 dark:hover:bg-orange-950/40"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  แชร์ QR
                </Button>
              </div>
            ) : (
              <p className="text-xs mt-0.5 text-amber-600 dark:text-amber-400 font-medium">
                สร้าง Foodfan ID เพื่อใช้งานโปรไฟล์สาธารณะของคุณ
              </p>
            )}
          </div>
        </div>

        <div className="relative">
          {imageSrc && (
            <div className="absolute inset-0 z-50 bg-background/95 backdrop-blur-sm rounded-xl flex flex-col items-center justify-center p-4 min-h-[400px]">
              <div className="relative h-64 w-full bg-black rounded-lg overflow-hidden mb-4">
                <Cropper
                  image={imageSrc}
                  crop={crop}
                  zoom={zoom}
                  aspect={1}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={onCropComplete}
                />
              </div>
              <div className="flex gap-2 w-full max-w-sm">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setImageSrc(null)}
                  className="flex-1"
                >
                  ยกเลิก
                </Button>
                <Button
                  type="button"
                  onClick={createCroppedImage}
                  className="flex-1 bg-orange-500 text-white"
                >
                  ยืนยัน
                </Button>
              </div>
            </div>
          )}

          <Card className="border-border/60 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-orange-500" />{" "}
                แก้ไขข้อมูลส่วนตัว
              </CardTitle>
              <CardDescription>
                ปรับแต่งชื่อ, รูปประจำตัว และเหรียญตราของคุณให้น่าจดจำ
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-8">
                <div className="space-y-4">
                  <Label className="text-sm font-semibold">
                    รูปประจำตัว (Avatar)
                  </Label>
                  <div className="flex flex-col items-center justify-center gap-4 mb-6">
                    <div className="relative h-28 w-28 rounded-full overflow-hidden border-4 border-background shadow-lg ring-2 ring-primary/20 bg-muted flex items-center justify-center">
                      {selectedAvatar ? (
                        <img
                          src={selectedAvatar}
                          alt="Avatar"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <UserCircle className="h-12 w-12 text-muted-foreground" />
                      )}
                    </div>
                    <Label
                      htmlFor="avatar-upload-profile"
                      className="cursor-pointer flex items-center gap-2 bg-orange-100 hover:bg-orange-200 text-orange-700 px-6 py-2.5 rounded-full font-bold transition-all border border-orange-200"
                    >
                      <Upload className="h-4 w-4" /> อัปโหลดรูปใหม่
                      <input
                        id="avatar-upload-profile"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleFileChange}
                        disabled={isAnyUpdating}
                      />
                    </Label>
                  </div>
                  <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
                    {customAvatarUrl && (
                      <button
                        type="button"
                        onClick={() => setSelectedAvatar(customAvatarUrl)}
                        className={cn(
                          "relative h-14 w-14 sm:h-16 sm:w-16 rounded-full overflow-hidden border-4 transition-all hover:scale-110 active:scale-95 bg-muted",
                          selectedAvatar === customAvatarUrl
                            ? "border-orange-500 ring-4 ring-orange-500/20"
                            : "border-transparent hover:border-muted-foreground/30",
                        )}
                      >
                        <img
                          src={customAvatarUrl}
                          alt="Custom"
                          className="h-full w-full object-cover"
                        />
                        {selectedAvatar === customAvatarUrl && (
                          <div className="absolute inset-0 bg-orange-500/10 flex items-center justify-center">
                            <Check className="text-white w-6 h-6 drop-shadow-md" />
                          </div>
                        )}
                      </button>
                    )}
                    {DEFAULT_AVATARS.map((url) => (
                      <button
                        key={url}
                        type="button"
                        onClick={() => setSelectedAvatar(url)}
                        className={cn(
                          "relative h-14 w-14 sm:h-16 sm:w-16 rounded-full overflow-hidden border-4 transition-all hover:scale-110 active:scale-95 bg-muted",
                          selectedAvatar === url
                            ? "border-orange-500 ring-4 ring-orange-500/20"
                            : "border-transparent hover:border-muted-foreground/30",
                        )}
                      >
                        <img
                          src={url}
                          alt="Option"
                          className="h-full w-full object-cover"
                        />
                        {selectedAvatar === url && (
                          <div className="absolute inset-0 bg-orange-500/10 flex items-center justify-center">
                            <Check className="text-white w-6 h-6" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <Label htmlFor="profile-name">
                    ชื่อที่ใช้แสดง (Display Name)
                  </Label>
                  <Input
                    id="profile-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-12 text-lg focus-visible:ring-orange-500"
                    maxLength={30}
                    disabled={isAnyUpdating}
                    required
                  />
                </div>

                <div className="pt-4 border-t border-dashed">
                  <EmojiSelector
                    value={selectedEmoji}
                    onChange={setSelectedEmoji}
                  />
                </div>
                {user?.id && (
                  <ExtendedProfileFields
                    userId={user.id}
                    currentFoodfanId={currentFoodfanId}
                    foodfanIdChangedAt={foodfanIdChangedAt}
                    foodfanIdInput={foodfanIdInput}
                    onFoodfanIdChange={handleFoodfanIdInputChange}
                    foodfanIdError={foodfanIdError}
                    onCreateFoodfanId={handleCreateFoodfanId}
                    isCreatingFoodfanId={isCreatingFoodfanId}
                    bio={bio}
                    onBioChange={setBio}
                    facebookUrl={facebookUrl}
                    onFacebookUrlChange={setFacebookUrl}
                    instagramUrl={instagramUrl}
                    onInstagramUrlChange={setInstagramUrl}
                    tiktokUrl={tiktokUrl}
                    onTiktokUrlChange={setTiktokUrl}
                    photos={profilePhotos}
                    onPhotosChange={setProfilePhotos}
                    disabled={isAnyUpdating}
                  />
                )}
              </CardContent>

              <CardFooter className="flex flex-col gap-4">
                <Button
                  type="submit"
                  disabled={!hasChanged || isAnyUpdating}
                  className="w-full h-12 text-lg font-bold bg-orange-500 hover:bg-orange-600 shadow-md transition-all"
                >
                  {isAnyUpdating ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />{" "}
                      กำลังบันทึกข้อมูล...
                    </>
                  ) : (
                    "บันทึกการเปลี่ยนแปลงทั้งหมด"
                  )}
                </Button>

                <div className="w-full bg-primary/5 border border-primary/20 rounded-xl p-5 text-center mt-2">
                  <p className="text-primary/80 font-medium mb-3 text-sm italic">
                    "ยิ่งสนับสนุนมาก ยิ่งปลดล็อค Badge สุดพิเศษได้มากขึ้น!"
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="border-primary text-primary hover:bg-primary/10"
                    onClick={() => router.push("/donate")}
                  >
                    <Heart className="w-4 h-4 mr-2 fill-current" />{" "}
                    ไปที่หน้าโดเนท
                  </Button>
                </div>
              </CardFooter>
            </form>
          </Card>
        </div>

        <div className="flex justify-center pt-4">
          <Button
            variant="ghost"
            onClick={() => router.push("/")}
            className="text-muted-foreground gap-2"
          >
            <Home className="w-4 h-4" /> กลับไปหน้าแรก
          </Button>
        </div>
      </div>

      {/* Pop-up แชร์ QR และแชร์ลิงค์ (แสดงเฉพาะเมื่อมี Foodfan ID แล้ว) */}
      {hasPersistedFoodfanId && currentFoodfanId && (
        <ShareProfileQrDialog
          open={isShareQrModalOpen}
          onOpenChange={setIsShareQrModalOpen}
          foodfanId={currentFoodfanId}
        />
      )}

      <Dialog open={isSuccessModalOpen} onOpenChange={setIsSuccessModalOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl p-6 text-center border-border">
          <DialogHeader className="flex flex-col items-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
              <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-500" />
            </div>
            <DialogTitle className="text-xl font-bold">
              บันทึกข้อมูลเรียบร้อยแล้ว
            </DialogTitle>
            <DialogDescription className="text-base text-muted-foreground">
              โปรไฟล์ของคุณถูกอัปเดตสำเร็จ
            </DialogDescription>
          </DialogHeader>
          <div className="mt-6 flex justify-center">
            <Button
              onClick={() => setIsSuccessModalOpen(false)}
              className="w-full sm:w-auto min-w-[120px] bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-semibold h-11"
            >
              ตกลง
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}