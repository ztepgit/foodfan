// src/components/profile/public-profile-view.tsx
"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent } from "@/src/components/ui/card";
import { Badge } from "@/src/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/src/components/ui/dialog";
import {
  ArrowLeft,
  Edit3,
  MessageSquare,
  ExternalLink,
  UserCircle,
  Loader2,
} from "lucide-react";
import { useI18n } from "@/src/i18n/context";
import { useChat } from "@/src/components/chat/ChatProvider";
import type { PublicProfileData } from "@/src/app/actions/public-profile";

interface PublicProfileViewProps {
  profile: PublicProfileData;
  isOwner: boolean;
  isAuthenticated: boolean;
}

export function PublicProfileView({
  profile,
  isOwner,
  isAuthenticated,
}: PublicProfileViewProps) {
  const router = useRouter();
  const { t } = useI18n();
  const { openChatWith, isOpeningRoom } = useChat();
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);

  const displayName = profile.displayName || profile.foodfanId;

  const handleSendMessage = async () => {
    if (!isAuthenticated) {
      router.push(
        `/login?next=${encodeURIComponent(`/profile/${profile.foodfanId}`)}`,
      );
      return;
    }

    await openChatWith(profile.userId, displayName, profile.avatarUrl);
  };

  const socialLinks = [
    profile.facebookUrl
      ? { label: "Facebook", url: profile.facebookUrl }
      : null,
    profile.instagramUrl
      ? { label: "Instagram", url: profile.instagramUrl }
      : null,
    profile.tiktokUrl ? { label: "TikTok", url: profile.tiktokUrl } : null,
  ].filter((item): item is { label: string; url: string } => item !== null);

  return (
    <main className="min-h-screen bg-background pb-20">
      <nav className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/")}
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t("publicProfile.backHome")}</span>
          </Button>
          <span className="text-xs font-mono text-muted-foreground">
            @{profile.foodfanId}
          </span>
        </div>
      </nav>

      <div className="max-w-2xl mx-auto px-4 pt-6 space-y-6">
        <Card className="border-border/60 shadow-lg overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-orange-400 via-amber-500 to-red-500" />

          <CardContent className="px-6 pb-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 mb-4">
              <div className="relative h-24 w-24 rounded-full overflow-hidden border-4 border-card bg-muted shadow-md flex items-center justify-center shrink-0">
                {profile.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.avatarUrl}
                    alt={displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserCircle className="w-12 h-12 text-muted-foreground" />
                )}
              </div>

              <div className="flex items-center gap-2">
                {isOwner ? (
                  <Button
                    onClick={() => router.push("/profile")}
                    variant="outline"
                    className="gap-2 font-semibold"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>{t("publicProfile.editProfile")}</span>
                  </Button>
                ) : (
                  <Button
                    onClick={handleSendMessage}
                    disabled={isOpeningRoom}
                    className="gap-2 font-semibold bg-orange-500 hover:bg-orange-600 text-white"
                  >
                    {isOpeningRoom ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <MessageSquare className="w-4 h-4" />
                    )}
                    <span>{t("publicProfile.sendMessage")}</span>
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-extrabold tracking-tight">
                  {displayName}
                </h1>
                {profile.emoji && (
                  <span className="text-xl" aria-label="User badge">
                    {profile.emoji}
                  </span>
                )}
              </div>
              <p className="text-sm font-mono font-semibold text-orange-600 dark:text-orange-400">
                @{profile.foodfanId}
              </p>
            </div>

            {profile.bio && (
              <p className="mt-4 text-sm text-foreground/90 whitespace-pre-wrap break-words leading-relaxed">
                {profile.bio}
              </p>
            )}

            {socialLinks.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Badge
                      variant="secondary"
                      className="px-3 py-1.5 text-xs font-medium gap-1.5 hover:bg-secondary/80 cursor-pointer"
                    >
                      <span>{social.label}</span>
                      <ExternalLink className="w-3 h-3" />
                    </Badge>
                  </a>
                ))}
              </div>
            )}

            {profile.photos.length > 0 && (
              <div className="mt-6 pt-5 border-t border-border/60 space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("publicProfile.photosTitle")}
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  {profile.photos.map((photo, idx) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setPreviewPhoto(photo.imageUrl)}
                      className="group relative aspect-square rounded-xl overflow-hidden border border-border bg-muted focus:outline-none focus:ring-2 focus:ring-orange-500"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.imageUrl}
                        alt={`${displayName} photo ${idx + 1}`}
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={Boolean(previewPhoto)}
        onOpenChange={(open) => {
          if (!open) setPreviewPhoto(null);
        }}
      >
        <DialogContent className="sm:max-w-xl p-2 bg-background border-border">
          <DialogTitle className="sr-only">
            {displayName} - @{profile.foodfanId}
          </DialogTitle>
          {previewPhoto && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewPhoto}
              alt={displayName}
              className="w-full max-h-[80vh] object-contain rounded-lg"
            />
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}