// src/components/result-banner.tsx
"use client";

import { useMemo, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/src/components/ui/card";
import { Button } from "@/src/components/ui/button";
import { Badge } from "@/src/components/ui/badge";
import { Flame, Zap, CheckCircle2, X, MapPin, DollarSign, UtensilsCrossed } from "lucide-react";
import { useI18n } from "@/src/i18n/context";
import type { Menu } from "@/src/types";
import { useCurrency } from "@/src/hooks/use-currency";
import { soundManager } from "@/src/lib/sound-manager"; // 🌟 เพิ่ม import soundManager

interface ResultBannerProps {
  menu: Menu | null;
  visible: boolean;
  onClose: () => void;
}

interface ConfettiPiece {
  left: number;
  delay: number;
  duration: number;
  size: number;
  color: string;
  rotation: number;
}

const BANNER_COLORS = ["#E84855", "#F9A620", "#2EC4B6", "#3185FC", "#8A2BE2"];

function seededRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function generateConfettiPieces(): ConfettiPiece[] {
  const colors = ["#E84855", "#F9A620", "#2EC4B6", "#3185FC", "#FF6B9D"];
  return Array.from({ length: 40 }, (_, i) => ({
    left: seededRandom(i * 7 + 1) * 100,
    delay: seededRandom(i * 7 + 2) * 0.5,
    duration: 2 + seededRandom(i * 7 + 3) * 2,
    size: 6 + seededRandom(i * 7 + 4) * 8,
    color: colors[i % colors.length],
    rotation: seededRandom(i * 7 + 5) * 360,
  }));
}

function Confetti() {
  const pieces = useMemo(() => generateConfettiPieces(), []);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {pieces.map((piece, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{
            left: `${piece.left}%`,
            top: -20,
            width: piece.size,
            height: piece.size * 0.6,
            backgroundColor: piece.color,
            borderRadius: 2,
          }}
          initial={{ y: -20, rotate: 0, opacity: 1 }}
          animate={{
            y: 600,
            rotate: piece.rotation + 720,
            opacity: [1, 1, 0],
          }}
          transition={{
            duration: piece.duration,
            delay: piece.delay,
            ease: "easeIn",
          }}
        />
      ))}
    </div>
  );
}

export function ResultBanner({
  menu,
  visible,
  onClose,
}: ResultBannerProps) {
  const { t, getCuisineName, language } = useI18n();
  const { formatPrice } = useCurrency();

  // 🌟 Logic การเล่นเสียงแบบ Safe (ป้องกัน StrictMode และ Race Condition)
  const prevVisible = useRef(visible);
  useEffect(() => {
    if (visible && !prevVisible.current) {
      soundManager.play("dingdong");
    }
    prevVisible.current = visible;
  }, [visible]);

  if (!menu) return null;

  const nationLabel = getCuisineName(menu.nation);
  const randomColorIndex = Math.floor(seededRandom(menu.id.charCodeAt(0) || 1) * BANNER_COLORS.length);
  const bannerColor = BANNER_COLORS[randomColorIndex];

  const handleFindRestaurant = () => {
    window.open(`http://googleusercontent.com/maps.google.com/?q=${encodeURIComponent(menu.name)}+${t("result.nearMe")}`, '_blank');
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/60 backdrop-blur-sm p-4"
          onClick={onClose}
        >
          <Confetti />
          <motion.div
            initial={{ scale: 0.3, opacity: 0, y: 60 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.5, opacity: 0, y: 40 }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 20,
              delay: 0.1,
            }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md"
          >
            <Card className="overflow-hidden border-0 shadow-2xl">
              <div
                className="relative flex flex-col items-center px-6 pb-8 pt-10"
                style={{
                  background: `linear-gradient(135deg, ${bannerColor}, ${bannerColor}dd)`,
                }}
              >
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-3 top-3 text-card hover:text-card/80 hover:bg-card/10"
                  onClick={onClose}
                  aria-label={t("result.close")}
                >
                  <X className="h-5 w-5" />
                </Button>

                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{
                    type: "spring",
                    stiffness: 300,
                    damping: 15,
                    delay: 0.3,
                  }}
                  className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-card/20 backdrop-blur-sm"
                >
                  <UtensilsCrossed className="h-8 w-8 text-card" />
                </motion.div>

                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="text-sm font-medium text-card/80 uppercase tracking-widest"
                >
                  {t("result.yourPick")}
                </motion.p>
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="mt-1 flex flex-col items-center justify-center text-center text-card"
                >
                  <h2 className="text-3xl font-bold text-balance line-clamp-2">
                    {menu.name}
                  </h2>

                  {language === "en" && menu.engKaraokeMenuName && (
                    <h3 className="text-xl font-semibold opacity-90 mt-1 leading-tight">
                      {menu.engKaraokeMenuName}
                    </h3>
                  )}

                  {language === "en" && menu.engMenuName && (
                    <p className="text-lg font-medium opacity-80 leading-tight">
                      {menu.engMenuName}
                    </p>
                  )}
                </motion.div>
              </div>

              <CardContent className="flex flex-col gap-4 px-6 pb-6 pt-5 bg-card">

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="text-center text-muted-foreground font-medium"
                >
                  {t("result.categoryLabel")} {menu.category}
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.55 }}
                  className="flex flex-wrap items-center justify-center gap-2"
                >
                  <Badge variant="secondary" className="gap-1 bg-secondary text-secondary-foreground">
                    <MapPin className="h-3 w-3" />
                    {nationLabel}
                  </Badge>

                  <Badge variant="secondary" className="gap-1 bg-secondary text-secondary-foreground">
                    <DollarSign className="h-3 w-3" />
                    {formatPrice(menu.priceMin)} - {formatPrice(menu.priceMax)}
                  </Badge>

                  {menu.isSpicy && (
                    <Badge variant="outline" className="gap-1 text-red-500 border-red-200 bg-red-50 dark:bg-red-950/30">
                      <Flame className="h-3 w-3" /> {t("result.spicyTag")}
                    </Badge>
                  )}
                  {menu.isFast && (
                    <Badge variant="outline" className="gap-1 text-amber-500 border-amber-200 bg-amber-50 dark:bg-amber-950/30">
                      <Zap className="h-3 w-3" /> {t("result.fastTag")}
                    </Badge>
                  )}
                  {menu.isSingleDish && (
                    <Badge variant="outline" className="gap-1 text-emerald-500 border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30">
                      <CheckCircle2 className="h-3 w-3" /> {t("result.singleDishTag")}
                    </Badge>
                  )}
                  {menu.isBuffet && (
                    <Badge className="bg-accent text-accent-foreground">
                      {t("result.buffet")}
                    </Badge>
                  )}
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.65 }}
                  className="flex flex-col gap-2 mt-2"
                >
                  <Button
                    onClick={handleFindRestaurant}
                    className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-base py-6 shadow-md transition-transform hover:scale-[1.02] flex items-center overflow-hidden"
                  >
                    <MapPin className="mr-2 h-5 w-5 shrink-0" />
                    <span className="truncate flex-1 text-center">
                      {t("result.findNearMe").replace("{menu}", menu.name)}
                    </span>
                  </Button>

                  <Button
                    variant="outline"
                    onClick={onClose}
                    className="w-full font-semibold text-base py-5"
                  >
                    {t("result.spinOk")}
                  </Button>
                </motion.div>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}