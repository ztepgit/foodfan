"use client";

import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/src/components/ui/card";
import { Button } from "@/src/components/ui/button";
import { Badge } from "@/src/components/ui/badge";
import { Star, X, MapPin, DollarSign, UtensilsCrossed } from "lucide-react";
import { useI18n } from "@/src/i18n/context";
import type { Restaurant } from "@/src/types";

interface ResultBannerProps {
  restaurant: Restaurant | null;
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

// Deterministic seeded random to avoid hydration mismatch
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
  restaurant,
  visible,
  onClose,
}: ResultBannerProps) {
  const { t, getCuisineName } = useI18n();

  if (!restaurant) return null;

  const nationLabel = getCuisineName(restaurant.nation);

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
              {/* Colorful top banner */}
              <div
                className="relative flex flex-col items-center px-6 pb-8 pt-10"
                style={{
                  background: `linear-gradient(135deg, ${restaurant.color}, ${restaurant.color}dd)`,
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

                <motion.h2
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="mt-1 text-center text-3xl font-bold text-card text-balance"
                >
                  {restaurant.name}
                </motion.h2>
              </div>

              <CardContent className="flex flex-col gap-4 px-6 pb-6 pt-5 bg-card">
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="text-center text-muted-foreground leading-relaxed"
                >
                  {restaurant.description}
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.55 }}
                  className="flex flex-wrap items-center justify-center gap-2"
                >
                  <Badge
                    variant="secondary"
                    className="gap-1 bg-secondary text-secondary-foreground"
                  >
                    <MapPin className="h-3 w-3" />
                    {nationLabel}
                  </Badge>
                  <Badge
                    variant="secondary"
                    className="gap-1 bg-secondary text-secondary-foreground"
                  >
                    <DollarSign className="h-3 w-3" />
                    {"$"}{restaurant.priceMin} - {"$"}{restaurant.priceMax}
                  </Badge>
                  <Badge
                    variant="secondary"
                    className="gap-1 bg-secondary text-secondary-foreground"
                  >
                    <Star className="h-3 w-3" />
                    {restaurant.rating.toFixed(1)}
                  </Badge>
                  {restaurant.isBuffet && (
                    <Badge className="bg-accent text-accent-foreground">
                      {t("result.buffet")}
                    </Badge>
                  )}
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.65 }}
                >
                  <Button
                    onClick={onClose}
                    className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-semibold text-base py-5"
                  >
                    {t("result.spinAgain")}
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
