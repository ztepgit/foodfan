// src/components/profile/share-profile-qr-dialog.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Link2,
  QrCode,
  Share2,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ShareProfileQrDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  foodfanId: string;
}

type ShareTab = "qr" | "link";

const QR_CANVAS_SIZE = 512;
const CENTER_LOGO_SIZE = 94; // ~18% ของขนาด QR (ขนาดเล็กมาตรฐานสำหรับ Error Correction Level H)
const LOGO_SRC = "/logo.png";

/**
 * แปลงรูปโลโก้ให้เป็นทรงกลมพร้อมขอบวงกลมสีขาวและพื้นหลังด้านนอกโปร่งใส
 * เพื่อให้เมื่อวางบน QR Code แล้วช่องว่างรอบโลโก้เป็นวงกลม (ไม่เป็นกรอบสี่เหลี่ยม)
 */
function buildCircularLogoDataUrl(
  src: string,
  outputSize = 200,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = outputSize;
      canvas.height = outputSize;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas context unavailable"));
        return;
      }

      const center = outputSize / 2;
      const outerRadius = center;
      const whiteRingWidth = Math.round(outputSize * 0.04);
      const innerClipRadius = outerRadius - whiteRingWidth;

      // 1. วาดวงกลมสีขาวรองรับด้านหลังโลโก้ (ส่วนนอกวงกลมจะโปร่งใส)
      ctx.clearRect(0, 0, outputSize, outputSize);
      ctx.beginPath();
      ctx.arc(center, center, outerRadius, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();

      // 2. ตัดขอบรูปโลโก้เป็นวงกลมด้านใน
      ctx.save();
      ctx.beginPath();
      ctx.arc(center, center, innerClipRadius, 0, Math.PI * 2);
      ctx.clip();

      const drawSize = innerClipRadius * 2;
      ctx.drawImage(
        img,
        whiteRingWidth,
        whiteRingWidth,
        drawSize,
        drawSize,
      );
      ctx.restore();

      resolve(canvas.toDataURL("image/png"));
    };

    img.onerror = () => reject(new Error("Failed to load logo image"));
    img.src = src;
  });
}

export function ShareProfileQrDialog({
  open,
  onOpenChange,
  foodfanId,
}: ShareProfileQrDialogProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<ShareTab>("qr");
  const [copied, setCopied] = useState(false);
  const [circularLogoUrl, setCircularLogoUrl] = useState<string | null>(null);
  const qrContainerRef = useRef<HTMLDivElement | null>(null);

  const normalizedId = foodfanId.trim();

  const profileUrl = useMemo(() => {
    const path = `/profile/${encodeURIComponent(normalizedId)}`;
    if (typeof window !== "undefined" && window.location?.origin) {
      return `${window.location.origin}${path}`;
    }
    return `https://foodfan.app${path}`;
  }, [normalizedId]);

  useEffect(() => {
    if (open) {
      setActiveTab("qr");
      setCopied(false);
    }
  }, [open]);

  useEffect(() => {
    let cancelled = false;

    buildCircularLogoDataUrl(LOGO_SRC, 200)
      .then((dataUrl) => {
        if (!cancelled) {
          setCircularLogoUrl(dataUrl);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCircularLogoUrl(LOGO_SRC);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleDownloadQr = () => {
    const canvas = qrContainerRef.current?.querySelector("canvas");
    if (!canvas) {
      toast({
        title: "ไม่พบรูป QR Code",
        variant: "destructive",
      });
      return;
    }

    try {
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `foodfan-qr-${normalizedId}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: "ดาวน์โหลด QR Code สำเร็จ",
        description: `บันทึกไฟล์ foodfan-qr-${normalizedId}.png เรียบร้อยแล้ว`,
      });
    } catch (err) {
      console.error("Download QR error:", err);
      toast({
        title: "ไม่สามารถดาวน์โหลด QR Code ได้",
        variant: "destructive",
      });
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopied(true);
      toast({
        title: "คัดลอกลิงค์โปรไฟล์แล้ว",
        description: profileUrl,
      });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        title: "ไม่สามารถคัดลอกลิงค์ได้",
        description: "กรุณาคัดลอกลิงค์ด้วยตนเอง",
        variant: "destructive",
      });
    }
  };

  const handleNativeShare = async () => {
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({
          title: `@${normalizedId} | Foodfan`,
          text: `ดูโปรไฟล์ของ @${normalizedId}`,
          url: profileUrl,
        });
      } catch {
        // ผู้ใช้กดยกเลิกการแชร์
      }
      return;
    }

    window.open(profileUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl p-6 border-border">
        <DialogHeader className="text-center space-y-1.5">
          <DialogTitle className="text-xl font-bold text-center">
            แชร์โปรไฟล์ของคุณ
          </DialogTitle>
          <DialogDescription className="text-center font-mono text-xs text-orange-600 dark:text-orange-400">
            @{normalizedId}
          </DialogDescription>
        </DialogHeader>

        {/* ตัวเลือกระหว่าง "แชร์ QR" (Default) กับ "แชร์ลิงค์" */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-muted p-1 mt-1">
          <button
            type="button"
            onClick={() => setActiveTab("qr")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-all cursor-pointer",
              activeTab === "qr"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <QrCode className="w-4 h-4 text-orange-500" />
            แชร์ QR
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("link")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-all cursor-pointer",
              activeTab === "link"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Link2 className="w-4 h-4 text-orange-500" />
            แชร์ลิงค์
          </button>
        </div>

        {/* เนื้อหาแท็บ 1: แชร์ QR (Default) */}
        {activeTab === "qr" && (
          <div className="mt-3 flex flex-col items-center space-y-4">
            <div
              ref={qrContainerRef}
              className="rounded-2xl border border-border bg-white p-4 shadow-sm flex flex-col items-center"
            >
              <QRCodeCanvas
                value={profileUrl}
                size={QR_CANVAS_SIZE}
                level="H"
                marginSize={2}
                bgColor="#FFFFFF"
                fgColor="#0F172A"
                imageSettings={
                  circularLogoUrl
                    ? {
                        src: circularLogoUrl,
                        height: CENTER_LOGO_SIZE,
                        width: CENTER_LOGO_SIZE,
                        excavate: false,
                      }
                    : undefined
                }
                className="!w-56 !h-56 sm:!w-60 sm:!h-60"
              />
              <p className="mt-2 text-xs font-mono font-semibold text-slate-700">
                @{normalizedId}
              </p>
            </div>

            <Button
              type="button"
              onClick={handleDownloadQr}
              className="w-full h-11 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold shadow-md gap-2"
            >
              <Download className="w-4 h-4" />
              ดาวน์โหลด QR Code
            </Button>
          </div>
        )}

        {/* เนื้อหาแท็บ 2: แชร์ลิงค์ */}
        {activeTab === "link" && (
          <div className="mt-3 space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                ลิงค์โปรไฟล์สาธารณะของคุณ
              </p>
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={profileUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="h-10 text-xs font-mono bg-muted/50"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  onClick={handleCopyLink}
                  aria-label="คัดลอกลิงค์"
                  className="h-10 w-10 shrink-0"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                onClick={handleCopyLink}
                className="h-11 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold gap-2"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4" />
                    คัดลอกแล้ว
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    คัดลอกลิงค์
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={handleNativeShare}
                className="h-11 rounded-xl font-semibold gap-2"
              >
                {typeof navigator !== "undefined" &&
                typeof navigator.share === "function" ? (
                  <>
                    <Share2 className="w-4 h-4" />
                    แชร์ลิงค์
                  </>
                ) : (
                  <>
                    <ExternalLink className="w-4 h-4" />
                    เปิดโปรไฟล์
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}