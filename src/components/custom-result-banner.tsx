// src/components/custom-result-banner.tsx
"use client";

import { useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/src/components/ui/button";
import { RefreshCw } from "lucide-react";
import { soundManager } from "@/src/lib/sound-manager";

interface CustomResultBannerProps {
  value: string;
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

export function CustomResultBanner({ value, visible, onClose }: CustomResultBannerProps) {

  // 🌟 ใช้ useRef เพื่อแทร็กว่าเล่นเสียงไปแล้วหรือยัง ป้องกันเสียงดังซ้ำซ้อนจาก React StrictMode
  const hasPlayedRef = useRef(false);

  useEffect(() => {
    if (visible && !hasPlayedRef.current) {
      hasPlayedRef.current = true;
      soundManager.play("dingdong");
    }

    // Reset กลับเป็น false เมื่อปิด Banner เผื่อสำหรับการสุ่มครั้งถัดไป
    if (!visible) {
      hasPlayedRef.current = false;
    }
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          {/* 🌟 เพิ่ม Confetti ตรงนี้ */}
          <Confetti />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -20 }}
            className="bg-card border border-border shadow-2xl rounded-3xl p-8 text-center space-y-6 relative overflow-hidden w-full max-w-sm"
          >
            {/* Background glow */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-blue-500/10 blur-3xl rounded-full pointer-events-none" />

            <div className="relative z-10 space-y-2">
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest">
                ผลลัพธ์ของคุณ
              </p>
              <h2 className="text-4xl font-extrabold text-foreground drop-shadow-sm py-4">
                {value}
              </h2>
            </div>

            <div className="relative z-10 pt-2">
              <Button
                onClick={onClose}
                className="w-full h-14 rounded-xl text-lg font-bold bg-gradient-to-r from-blue-600 to-teal-500 hover:from-blue-700 hover:to-teal-600 text-white shadow-lg transition-transform active:scale-95"
              >
                <RefreshCw className="mr-2 w-5 h-5" /> รับทราบ!
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}