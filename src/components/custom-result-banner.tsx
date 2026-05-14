// src/components/custom-result-banner.tsx
"use client";

import { useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/src/components/ui/button";
import { RefreshCw } from "lucide-react";
import { soundManager } from "@/src/lib/sound-manager"; // 🌟 เพิ่ม import soundManager

interface CustomResultBannerProps {
  value: string;
  visible: boolean;
  onClose: () => void;
}

export function CustomResultBanner({ value, visible, onClose }: CustomResultBannerProps) {
  const prevVisible = useRef(visible); // 🌟 ใช้ useRef เพื่อแทร็กสถานะก่อนหน้า

  // 🌟 Logic การเล่นเสียงแบบ Safe (ป้องกัน StrictMode และ Race Condition)
  useEffect(() => {
    if (visible && !prevVisible.current) {
      soundManager.play("dingdong");
    }
    prevVisible.current = visible;
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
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