// src/components/custom-wheel.tsx
"use client";

import { useRef, useEffect, useState, useCallback, useMemo } from "react";
import { motion, useAnimation, AnimatePresence } from "framer-motion";
import { Button } from "@/src/components/ui/button";

// 🌟 Import Server Action ใหม่
import { logCustomSpin } from "@/src/app/actions/custom-spin";
import { isAuthSessionMissingError } from "@supabase/supabase-js";

interface CustomWheelProps {
  items: string[];
  isSpinning: boolean;
  spinId: number;
  onSpinStart: () => void;
  onSpinComplete: (result: string) => void;
}

export function CustomWheel({
  items,
  isSpinning,
  spinId,
  onSpinStart,
  onSpinComplete,
}: CustomWheelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controls = useAnimation();
  const currentRotationRef = useRef(0);

  const isAnimatingRef = useRef(false);
  const lastHandledSpinRef = useRef<number>(0);

  const [showLocalReveal, setShowLocalReveal] = useState(false);
  const [isCooldown, setIsCooldown] = useState(false);

  const segmentCount = items.length || 1;
  const segmentAngle = useMemo(() => 360 / segmentCount, [segmentCount]);

  const drawWheel = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const displaySize = canvas.clientWidth;
    if (displaySize === 0) return;
    canvas.width = displaySize * dpr;
    canvas.height = displaySize * dpr;
    ctx.scale(dpr, dpr);

    const centerX = displaySize / 2;
    const centerY = displaySize / 2;
    const radius = displaySize / 2 - 8;

    ctx.clearRect(0, 0, displaySize, displaySize);

    if (items.length === 0) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fillStyle = "#1e293b";
      ctx.fill();
      return;
    }

    const anglePerSegment = (Math.PI * 2) / segmentCount;
    const sliceEven = "#1e293b";
    const sliceOdd = "#0f172a";

    for (let i = 0; i < segmentCount; i++) {
      const startAngle = i * anglePerSegment;
      const endAngle = startAngle + anglePerSegment;

      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? sliceEven : sliceOdd;
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.03)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(startAngle + anglePerSegment / 2);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = `500 ${radius * 0.1}px sans-serif`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      const text = items[i].length > 12 ? items[i].substring(0, 10) + '..' : items[i];
      ctx.fillText(text, radius * 0.85, 0);
      ctx.restore();
    }

    const gradient = ctx.createLinearGradient(0, 0, displaySize, displaySize);
    gradient.addColorStop(0, "#3b82f6");
    gradient.addColorStop(1, "#10b981");
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 0.18, 0, Math.PI * 2);
    ctx.fillStyle = "#020617";
    ctx.fill();
    ctx.strokeStyle = "rgba(59, 130, 246, 0.4)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [segmentCount, items]);

  useEffect(() => {
    drawWheel();
    const handleResize = () => drawWheel();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [drawWheel]);

  useEffect(() => {
    setShowLocalReveal(false);
  }, [spinId]);

  useEffect(() => {
    const spinWheel = async () => {
      if (items.length === 0 || isAnimatingRef.current || lastHandledSpinRef.current === spinId || spinId === 0) {
        return;
      }

      lastHandledSpinRef.current = spinId;
      isAnimatingRef.current = true;
      controls.stop();

      const winnerIndex = Math.floor(Math.random() * items.length);
      const winnerItem = items[winnerIndex];

      const winnerCenterAngle = winnerIndex * segmentAngle + segmentAngle / 2;
      let targetAngle = 270 - winnerCenterAngle;
      while (targetAngle < 0) targetAngle += 360;

      const fullSpins = 5 + Math.floor(Math.random() * 3);
      const currentNormalized = currentRotationRef.current % 360;

      let additionalRotation = targetAngle - currentNormalized;
      while (additionalRotation < 0) additionalRotation += 360;

      const totalRotation = currentRotationRef.current + (fullSpins * 360) + additionalRotation;

      try {
        await controls.start({
          rotate: totalRotation,
          transition: { duration: 4.2, ease: "easeOut" },
        });

        currentRotationRef.current = totalRotation;

        // 🌟 บันทึก event ลง custom table (Fire & Forget เพื่อไม่ให้ UI สะดุด)
        logCustomSpin(items).catch(console.error);

        setTimeout(() => {
          setShowLocalReveal(true);
          setTimeout(() => {
            onSpinComplete(winnerItem);
          }, 700);
        }, 300);

      } catch (e) {
        onSpinComplete(winnerItem);
      } finally {
        // Reset flag ให้สุ่มต่อได้ทันที ป้องกันอาการ Deadlock
        isAnimatingRef.current = false;
      }
    };

    spinWheel();
  }, [spinId, items, segmentAngle, controls, onSpinComplete]);

  const handleStartClick = () => {
    if (isSpinning || items.length === 0 || isCooldown) return;
    setIsCooldown(true);
    onSpinStart();
    setTimeout(() => setIsCooldown(false), 1000);
  };

  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-[360px] mx-auto relative">
      <div className="relative w-full aspect-square flex justify-center items-center rounded-full">
        <div className="absolute -top-4 left-1/2 z-30 -translate-x-1/2 flex flex-col items-center drop-shadow-[0_0_12px_rgba(59,130,246,0.8)]">
          <div className="w-2.5 h-2.5 rounded-full bg-white mb-0.5 shadow-[0_0_10px_#fff]" />
          <svg width="20" height="24" viewBox="0 0 20 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M10 24L0 0H20L10 24Z" fill="url(#pointer-grad-custom)" />
            <defs>
              <linearGradient id="pointer-grad-custom" x1="10" y1="0" x2="10" y2="24" gradientUnits="userSpaceOnUse">
                <stop stopColor="#34d399" />
                <stop offset="1" stopColor="#3b82f6" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        <div className="absolute inset-0 rounded-full pointer-events-none shadow-[inset_0_0_30px_rgba(0,0,0,0.7)] z-20" />

        <motion.div
          animate={controls}
          initial={{ rotate: currentRotationRef.current }}
          className={`relative w-full h-full transition-all duration-700 ease-out ${showLocalReveal ? 'scale-95 blur-[3px] opacity-40' : 'scale-100 blur-0 opacity-100'}`}
        >
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full rounded-full bg-slate-900"
            style={{ boxShadow: "0 0 0 8px #0f172a, 0 20px 40px rgba(0,0,0,0.5)" }}
          />
        </motion.div>
      </div>

      <Button
        onClick={handleStartClick}
        disabled={isSpinning || items.length === 0}
        size="lg"
        className="relative w-full h-16 rounded-2xl overflow-hidden group transition-transform active:scale-[0.98] disabled:opacity-60 disabled:hover:scale-100 disabled:cursor-not-allowed border-0"
      >
        {/* 🌟 Background Gradient อนิเมชันโทนสีฟ้า */}
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-teal-500 to-blue-600 bg-[length:200%_auto] animate-gradient" />
        <div className="absolute inset-0 opacity-0 group-hover:opacity-20 transition-opacity bg-gradient-to-b from-white to-transparent" />

        <span className="relative z-10 text-xl font-bold text-white tracking-wide drop-shadow-sm flex items-center justify-center gap-2">
          {isSpinning ? (
            <>กำลังสุ่ม<span className="animate-pulse">...</span></>
          ) : items.length === 0 ? (
            <>กรุณาเพิ่มรายการ</>
          ) : (
            <>เริ่มสุ่ม</>
          )}
        </span>
      </Button>
    </div>
  );
}