// src/components/profile/extended-profile-fields.tsx
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Textarea } from "@/src/components/ui/textarea";
import { Button } from "@/src/components/ui/button";
import {
  AtSign,
  Clock,
  ImagePlus,
  Loader2,
  Trash2,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  AlertCircle,
} from "lucide-react";
import imageCompression from "browser-image-compression";
import { createBrowserClient } from "@supabase/ssr";
import { useToast } from "@/hooks/use-toast";
import { useI18n } from "@/src/i18n/context";
import {
  ALLOWED_PROFILE_PHOTO_MIME_TYPES,
  FOODFAN_ID_MAX_LENGTH,
  FOODFAN_ID_MIN_LENGTH,
  MAX_PROFILE_BIO_LENGTH,
  MAX_PROFILE_PHOTOS,
  MAX_PROFILE_PHOTO_SIZE_BYTES,
  buildProfilePhotoStoragePath,
  formatBangkokDateTime,
  getFoodfanIdCooldownStatus,
  validateAndNormalizeFoodfanIdForSave,
  validateSocialUrl,
} from "@/lib/validations/foodfan-id";

interface ExtendedProfileFieldsProps {
  userId: string;
  currentFoodfanId: string | null;
  foodfanIdChangedAt: string | null;
  foodfanIdInput: string;
  onFoodfanIdChange: (value: string) => void;
  foodfanIdError?: string | null;
  onCreateFoodfanId?: () => Promise<void> | void;
  isCreatingFoodfanId?: boolean;
  bio: string;
  onBioChange: (value: string) => void;
  facebookUrl: string;
  onFacebookUrlChange: (value: string) => void;
  instagramUrl: string;
  onInstagramUrlChange: (value: string) => void;
  tiktokUrl: string;
  onTiktokUrlChange: (value: string) => void;
  photos: string[];
  onPhotosChange: (photos: string[]) => void;
  disabled?: boolean;
}

export function ExtendedProfileFields({
  userId,
  currentFoodfanId,
  foodfanIdChangedAt,
  foodfanIdInput,
  onFoodfanIdChange,
  foodfanIdError = null,
  onCreateFoodfanId,
  isCreatingFoodfanId = false,
  bio,
  onBioChange,
  facebookUrl,
  onFacebookUrlChange,
  instagramUrl,
  onInstagramUrlChange,
  tiktokUrl,
  onTiktokUrlChange,
  photos,
  onPhotosChange,
  disabled = false,
}: ExtendedProfileFieldsProps) {
  const { t, language } = useI18n();
  const { toast } = useToast();
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );

  // ใช้ค่า currentFoodfanId ที่บันทึกสำเร็จแล้วจากฐานข้อมูลเป็นตัวควบคุมการปลดล็อกเท่านั้น
  const hasPersistedFoodfanId = Boolean(
    currentFoodfanId && currentFoodfanId.trim().length > 0,
  );
  const isExtendedLocked = !hasPersistedFoodfanId;

  const cooldown = getFoodfanIdCooldownStatus(
    currentFoodfanId,
    foodfanIdChangedAt,
  );
  const isIdLocked = Boolean(currentFoodfanId && !cooldown.canChange);

  const trimmedId = foodfanIdInput.trim();
  const idValidation =
    trimmedId.length > 0
      ? validateAndNormalizeFoodfanIdForSave(trimmedId)
      : null;

  const fbValidation =
    facebookUrl.trim().length > 0
      ? validateSocialUrl(facebookUrl, "facebook")
      : null;
  const igValidation =
    instagramUrl.trim().length > 0
      ? validateSocialUrl(instagramUrl, "instagram")
      : null;
  const ttValidation =
    tiktokUrl.trim().length > 0 ? validateSocialUrl(tiktokUrl, "tiktok") : null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isExtendedLocked) {
      toast({
        title:
          "กรุณาสร้าง Foodfan ID ก่อน จึงจะสามารถเพิ่ม Bio, Social Links และรูปภาพใน Gallery ได้",
        variant: "destructive",
      });
      e.target.value = "";
      return;
    }

    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const remainingSlots = MAX_PROFILE_PHOTOS - photos.length;
    if (remainingSlots <= 0) {
      toast({
        title: t("profile.photosMaxError"),
        variant: "destructive",
      });
      return;
    }

    const selectedFiles = Array.from(fileList).slice(0, remainingSlots);
    setIsUploadingPhotos(true);

    try {
      const uploadedUrls: string[] = [];
      const batchTimestamp = Date.now();

      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];

        if (!ALLOWED_PROFILE_PHOTO_MIME_TYPES.has(file.type)) {
          toast({
            title: t("profile.photoTypeError"),
            variant: "destructive",
          });
          continue;
        }

        if (file.size > MAX_PROFILE_PHOTO_SIZE_BYTES) {
          toast({
            title: t("profile.fileTooLarge"),
            description: t("profile.fileSizeLimit"),
            variant: "destructive",
          });
          continue;
        }

        let uploadBlob: Blob = file;
        try {
          uploadBlob = await imageCompression(file, {
            maxSizeMB: 0.6,
            maxWidthOrHeight: 1280,
            useWebWorker: true,
            fileType: "image/webp",
          });
        } catch {
          // ใช้ไฟล์ต้นฉบับหากบีบอัดไม่สำเร็จ
        }

        const storagePath = buildProfilePhotoStoragePath(
          userId,
          batchTimestamp,
          i,
        );
        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(storagePath, uploadBlob, {
            cacheControl: "3600",
            upsert: false,
            contentType: "image/webp",
          });

        if (uploadError) {
          toast({
            title: t("profile.uploadError"),
            description: uploadError.message,
            variant: "destructive",
          });
          continue;
        }

        const { data: publicUrlData } = supabase.storage
          .from("avatars")
          .getPublicUrl(storagePath);

        if (publicUrlData?.publicUrl) {
          uploadedUrls.push(publicUrlData.publicUrl);
        }
      }

      if (uploadedUrls.length > 0) {
        onPhotosChange(
          [...photos, ...uploadedUrls].slice(0, MAX_PROFILE_PHOTOS),
        );
      }
    } finally {
      setIsUploadingPhotos(false);
      e.target.value = "";
    }
  };

  const handleRemovePhoto = (index: number) => {
    if (isExtendedLocked) return;
    onPhotosChange(photos.filter((_, idx) => idx !== index));
  };

  const handleMovePhoto = (index: number, direction: -1 | 1) => {
    if (isExtendedLocked) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= photos.length) return;
    const next = [...photos];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    onPhotosChange(next);
  };

  return (
    <div className="space-y-6 pt-4 border-t border-dashed">
      {/* 1. Foodfan ID */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Label
            htmlFor="foodfan-id-input"
            className="text-sm font-semibold flex items-center gap-1.5"
          >
            <AtSign className="w-4 h-4 text-orange-500" />
            <span>Foodfan ID</span>
          </Label>

          {currentFoodfanId ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              asChild
              className="h-8 gap-1.5 border-orange-200 bg-orange-50/80 text-orange-700 hover:bg-orange-100 hover:text-orange-800 dark:border-orange-500/30 dark:bg-orange-500/10 dark:text-orange-300 dark:hover:bg-orange-500/20 font-semibold"
            >
              <Link
                href={`/profile/${encodeURIComponent(currentFoodfanId)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>ดูโปรไฟล์สาธารณะของคุณ</span>
              </Link>
            </Button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>สร้าง Foodfan ID เพื่อใช้งานโปรไฟล์สาธารณะของคุณ</span>
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex items-center flex-1">
            <span className="absolute left-3.5 text-muted-foreground font-semibold select-none">
              @
            </span>
            <Input
              id="foodfan-id-input"
              value={foodfanIdInput}
              onChange={(e) => onFoodfanIdChange(e.target.value)}
              placeholder="boyza123"
              maxLength={FOODFAN_ID_MAX_LENGTH}
              disabled={disabled || isIdLocked || isCreatingFoodfanId}
              autoComplete="off"
              aria-invalid={Boolean(
                (!isIdLocked && idValidation && !idValidation.valid) ||
                  foodfanIdError,
              )}
              className="h-11 pl-8 font-mono text-base focus-visible:ring-orange-500"
            />
          </div>

          {!hasPersistedFoodfanId && onCreateFoodfanId && (
            <Button
              type="button"
              onClick={onCreateFoodfanId}
              disabled={
                disabled ||
                isCreatingFoodfanId ||
                trimmedId.length === 0 ||
                Boolean(idValidation && !idValidation.valid)
              }
              className="h-11 px-5 bg-orange-500 hover:bg-orange-600 text-white font-semibold shrink-0"
            >
              {isCreatingFoodfanId ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  กำลังสร้าง ID...
                </>
              ) : (
                "สร้าง Foodfan ID"
              )}
            </Button>
          )}
        </div>

        {!isIdLocked && idValidation && !idValidation.valid && (
          <p className="text-xs text-destructive font-medium">
            {idValidation.message}
          </p>
        )}

        {!isIdLocked && foodfanIdError && (
          <p
            role="alert"
            className="flex items-center gap-1.5 text-xs text-destructive font-medium"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{foodfanIdError}</span>
          </p>
        )}

        {isIdLocked && cooldown.nextChangeAt ? (
          <div className="flex items-start gap-2 rounded-lg bg-muted/70 px-3 py-2 text-xs text-muted-foreground">
            <Clock className="w-4 h-4 shrink-0 mt-0.5 text-orange-500" />
            <span>
              {t("profile.foodfanIdLocked")}{" "}
              <strong className="text-foreground">
                {formatBangkokDateTime(cooldown.nextChangeAt, language)}
              </strong>{" "}
              ({cooldown.remainingDays} {t("profile.daysRemaining")})
            </span>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            {t("profile.foodfanIdHint")
              .replace("{min}", String(FOODFAN_ID_MIN_LENGTH))
              .replace("{max}", String(FOODFAN_ID_MAX_LENGTH))}
          </p>
        )}
      </div>

      {isExtendedLocked && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-300/80 bg-amber-50/90 px-3.5 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <span>
            กรุณาสร้าง Foodfan ID ก่อน จึงจะสามารถเพิ่ม Bio, Social Links
            และรูปภาพใน Gallery ได้
          </span>
        </div>
      )}

      {/* 2. Bio */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="profile-bio" className="text-sm font-semibold">
            {t("profile.bioLabel")}
          </Label>
          <span className="text-xs text-muted-foreground">
            {bio.length}/{MAX_PROFILE_BIO_LENGTH}
          </span>
        </div>
        <Textarea
          id="profile-bio"
          value={bio}
          onChange={(e) => onBioChange(e.target.value)}
          placeholder={t("profile.bioPlaceholder")}
          maxLength={MAX_PROFILE_BIO_LENGTH}
          rows={3}
          disabled={disabled || isExtendedLocked}
          className="resize-none focus-visible:ring-orange-500"
        />
      </div>

      {/* 3. Social Links */}
      <div className="space-y-3">
        <Label className="text-sm font-semibold block">
          {t("profile.socialLinksLabel")}
        </Label>

        <div className="grid grid-cols-1 gap-3">
          <div className="space-y-1">
            <Label
              htmlFor="facebook-url"
              className="text-xs text-muted-foreground"
            >
              Facebook URL
            </Label>
            <Input
              id="facebook-url"
              type="url"
              value={facebookUrl}
              onChange={(e) => onFacebookUrlChange(e.target.value)}
              placeholder="https://www.facebook.com/username"
              disabled={disabled || isExtendedLocked}
              className="h-10 text-sm focus-visible:ring-orange-500"
            />
            {fbValidation && !fbValidation.valid && (
              <p className="text-xs text-destructive font-medium">
                {fbValidation.message}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <Label
              htmlFor="instagram-url"
              className="text-xs text-muted-foreground"
            >
              Instagram URL
            </Label>
            <Input
              id="instagram-url"
              type="url"
              value={instagramUrl}
              onChange={(e) => onInstagramUrlChange(e.target.value)}
              placeholder="https://www.instagram.com/username"
              disabled={disabled || isExtendedLocked}
              className="h-10 text-sm focus-visible:ring-orange-500"
            />
            {igValidation && !igValidation.valid && (
              <p className="text-xs text-destructive font-medium">
                {igValidation.message}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <Label
              htmlFor="tiktok-url"
              className="text-xs text-muted-foreground"
            >
              TikTok URL
            </Label>
            <Input
              id="tiktok-url"
              type="url"
              value={tiktokUrl}
              onChange={(e) => onTiktokUrlChange(e.target.value)}
              placeholder="https://www.tiktok.com/@username"
              disabled={disabled || isExtendedLocked}
              className="h-10 text-sm focus-visible:ring-orange-500"
            />
            {ttValidation && !ttValidation.valid && (
              <p className="text-xs text-destructive font-medium">
                {ttValidation.message}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 4. Additional Photos (Max 4) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-semibold">
            {t("profile.photosLabel")} ({photos.length}/{MAX_PROFILE_PHOTOS})
          </Label>

          {photos.length < MAX_PROFILE_PHOTOS && (
            <Label
              htmlFor="extended-photos-upload"
              aria-disabled={disabled || isUploadingPhotos || isExtendedLocked}
              className={
                disabled || isUploadingPhotos || isExtendedLocked
                  ? "inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-muted text-muted-foreground border border-border opacity-60 cursor-not-allowed pointer-events-none"
                  : "cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-orange-100 hover:bg-orange-200 text-orange-700 border border-orange-200 transition-colors"
              }
            >
              {isUploadingPhotos ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ImagePlus className="w-3.5 h-3.5" />
              )}
              <span>{t("profile.addPhotoBtn")}</span>
              <input
                id="extended-photos-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                className="hidden"
                onChange={handlePhotoUpload}
                disabled={disabled || isUploadingPhotos || isExtendedLocked}
              />
            </Label>
          )}
        </div>

        {photos.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {photos.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="group relative aspect-square rounded-xl overflow-hidden border border-border bg-muted"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={`Profile photo ${idx + 1}`}
                  className="h-full w-full object-cover"
                />

                <div className="absolute inset-x-0 bottom-0 p-1.5 bg-black/60 flex items-center justify-between gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      disabled={disabled || isExtendedLocked || idx === 0}
                      onClick={() => handleMovePhoto(idx, -1)}
                      className="h-6 w-6 text-white hover:bg-white/20"
                      aria-label="Move left"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      disabled={
                        disabled ||
                        isExtendedLocked ||
                        idx === photos.length - 1
                      }
                      onClick={() => handleMovePhoto(idx, 1)}
                      className="h-6 w-6 text-white hover:bg-white/20"
                      aria-label="Move right"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>

                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={disabled || isExtendedLocked}
                    onClick={() => handleRemovePhoto(idx)}
                    className="h-6 w-6 text-red-300 hover:text-red-200 hover:bg-red-500/30"
                    aria-label="Remove photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            {t("profile.photosEmptyHint")}
          </p>
        )}
      </div>
    </div>
  );
}