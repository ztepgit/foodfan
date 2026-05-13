// src/components/custom-result-banner.tsx
"use client";

import { motion } from "framer-motion";
import { Button } from "@/src/components/ui/button";
import { RefreshCw } from "lucide-react";

interface CustomResultBannerProps {
  value: string;
  visible: boolean;
  onClose: () => void;
}

export function CustomResultBanner({ value, visible, onClose }: CustomResultBannerProps) {
  if (!visible) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: -20 }}
      className="bg-card border border-border shadow-xl rounded-3xl p-6 text-center space-y-6 relative overflow-hidden"
    >
      {/* Background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-32 bg-blue-500/20 blur-3xl rounded-full" />
      
      <div className="relative z-10 space-y-2">
        <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest">
          ผลลัพธ์ของคุณ
        </p>
        <h2 className="text-4xl font-extrabold text-foreground drop-shadow-sm">
          {value}
        </h2>
      </div>

      <div className="relative z-10 flex gap-3">
        <Button onClick={onClose} className="w-full h-12 rounded-xl text-md font-bold bg-gradient-to-r from-blue-600 to-teal-500 hover:from-blue-700 hover:to-teal-600 text-white">
          <RefreshCw className="mr-2 w-5 h-5" /> รับทราบ!
        </Button>
      </div>
    </motion.div>
  );
}