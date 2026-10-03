// src/components/magic-wheel.tsx
"use client";

import { useRef, useEffect, useState, useCallback, useMemo } from "react";
import { motion, useAnimation, AnimatePresence } from "framer-motion";
import { Button } from "@/src/components/ui/button";
import type { Menu } from "@/src/types";
import { useI18n } from "@/src/i18n/context";
import { DiceIcon } from "@/src/components/icons/dice-icon";

interface MagicWheelProps {
  disabled: boolean;
  targetMenu?: Menu | null; // 🔒 ควรเป็นค่าที่ถูกล็อคมาจาก Parent แล้ว
  onSpinComplete: () => void;
  isSpinning: boolean;
  onSpinStart: () => void; // ✅ ไม่ต้องรับ/ส่ง spinId กลับแล้ว พ่อเป็นคนคุม
  spinId: number; // 🌟 รับ spinId จาก Parent เพื่อเป็น Source of Truth เดี่ยวๆ
}

export function MagicWheel({
  disabled,
  targetMenu,
  onSpinComplete,
  isSpinning,
  onSpinStart,
  spinId, 
}: MagicWheelProps) {
  const { t, language } = useI18n(); // 🌟 ดึง language มาใช้
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controls = useAnimation();
  const currentRotationRef = useRef(0);
  
  // Guard ป้องกัน useEffect ยิง Animation ซ้ำซ้อน
  const isAnimatingRef = useRef(false);
  const lastHandledSpinRef = useRef<number>(0); 

  const [hasStarted, setHasStarted] = useState(false);
  const [showLocalReveal, setShowLocalReveal] = useState(false);
  const [isCooldown, setIsCooldown] = useState(false);

  // 🌟 หมวดหมู่วงล้อหลอกตา ย้ายเข้ามาเพื่อให้ดึงคำแปลได้
  const wheelCategories = useMemo(() => [
    { id: "rice", label: t("category.rice") },
    { id: "noodle", label: t("category.noodle") },
    { id: "grill", label: t("category.grill") },
    { id: "spicy", label: t("category.spicy") },
    { id: "soup", label: t("category.soup") },
    { id: "fast", label: t("category.fast") },
    { id: "heavy", label: t("category.heavy") },
    { id: "light", label: t("category.light") },
    { id: "buffet", label: t("category.buffet") },
    { id: "random", label: t("category.random") },
  ], [t]);

  // คำนวณด้วย useMemo เพื่อประสิทธิภาพ
  const segmentCount = wheelCategories.length;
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
      ctx.font = `500 ${radius * 0.11}px sans-serif`; 
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(wheelCategories[i].label, radius * 0.82, 0);
      ctx.restore();
    }

    // วาดขอบและแกนกลาง
    const gradient = ctx.createLinearGradient(0, 0, displaySize, displaySize);
    gradient.addColorStop(0, "#c084fc"); 
    gradient.addColorStop(1, "#ec4899"); 
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 0.18, 0, Math.PI * 2);
    ctx.fillStyle = "#020617"; 
    ctx.fill();
    ctx.strokeStyle = "rgba(192, 132, 252, 0.4)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 0.1, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.fill();
  }, [segmentCount, wheelCategories]);

  useEffect(() => {
    drawWheel();
    const handleResize = () => drawWheel();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [drawWheel]);

  // ✅ FIX 5: Reset reveal ทันทีที่เริ่มหมุนรอบใหม่
  useEffect(() => {
    setShowLocalReveal(false);
  }, [spinId]);

  useEffect(() => {
    const spinWheel = async () => {
      // ✅ FIX 1: เช็คจาก spinId ล้วนๆ (targetMenu ต้องมีค่าที่ล็อคมาแล้ว)
      if (!targetMenu || isAnimatingRef.current || lastHandledSpinRef.current === spinId || spinId === 0) {
        return;
      }

      // ล็อคว่าตานี้กำลังทำงานแล้ว ห้ามใครแย่ง
      lastHandledSpinRef.current = spinId;
      isAnimatingRef.current = true;

      // ✅ FIX 4: หยุด Animation ที่อาจจะค้างอยู่ก่อนเริ่มใหม่แบบเด็ดขาด
      controls.stop(); 

      // --- Logic หามุมของเดิมของคุณ ---
      let winnerIndex = wheelCategories.findIndex(c => c.id === "random"); 
      const name = targetMenu.name.toLowerCase();
      const cat = targetMenu.category?.toLowerCase() || "";
      
      if (targetMenu.isBuffet) winnerIndex = wheelCategories.findIndex(c => c.id === "buffet");
      else if (targetMenu.isSpicy) winnerIndex = wheelCategories.findIndex(c => c.id === "spicy");
      else if (name.includes("เส้น") || name.includes("ก๋วยเตี๋ยว") || cat.includes("noodle")) winnerIndex = wheelCategories.findIndex(c => c.id === "noodle");
      else if (name.includes("ข้าว") || cat.includes("rice")) winnerIndex = wheelCategories.findIndex(c => c.id === "rice");
      else if (name.includes("ย่าง") || cat.includes("grill")) winnerIndex = wheelCategories.findIndex(c => c.id === "grill");
      else if (name.includes("ต้ม") || cat.includes("soup")) winnerIndex = wheelCategories.findIndex(c => c.id === "soup");
      else if (targetMenu.isFast) winnerIndex = wheelCategories.findIndex(c => c.id === "fast");

      const winnerCenterAngle = winnerIndex * segmentAngle + segmentAngle / 2;
      let targetAngle = 270 - winnerCenterAngle;
      while (targetAngle < 0) targetAngle += 360;
      
      const fullSpins = 4 + Math.floor(Math.random() * 2);
      const currentNormalized = currentRotationRef.current % 360;
      
      let additionalRotation = targetAngle - currentNormalized;
      while (additionalRotation < 0) additionalRotation += 360;
      
      const totalRotation = currentRotationRef.current + (fullSpins * 360) + additionalRotation;

      try {
        await controls.start({
          rotate: totalRotation,
          transition: {
            duration: 4.2, 
            ease: "easeOut"
          },
        });

        currentRotationRef.current = totalRotation;
        
        setTimeout(() => {
          setShowLocalReveal(true);
          setTimeout(() => {
            onSpinComplete();
          }, 700); 
        }, 300);

      } finally {
        // ปลดล็อคเมื่อจบ
        setTimeout(() => {
          isAnimatingRef.current = false;
        }, 1200); 
      }
    };

    // 🚀 ยิงแค่เมื่อมี spinId ใหม่โผล่มาเท่านั้น!
    spinWheel();
  }, [spinId]); // 🎯 FIX 1: ตัด isSpinning และ targetMenu ออกจาก dependency อย่างเด็ดขาด

  const handleStartClick = () => {
    if (isSpinning || disabled || isCooldown) return;
    
    setIsCooldown(true);
    if (!hasStarted) setHasStarted(true);

    // ✅ FIX 2: ให้ Parent เป็นคนจัดการเรื่องสร้าง spinId และ state อื่นๆ 
    onSpinStart(); 

    setTimeout(() => setIsCooldown(false), 1000);
  };

  console.log("TARGET MENU EN:", {
  name: targetMenu?.name,
  engKaraokeMenuName: targetMenu?.engKaraokeMenuName,
  engMenuName: targetMenu?.engMenuName,
  language,
});

  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-[360px] mx-auto relative">
      <div className="relative w-full aspect-square flex justify-center items-center rounded-full">
        
        {/* Glowing Neon Pointer */}
        <div className="absolute -top-4 left-1/2 z-30 -translate-x-1/2 flex flex-col items-center drop-shadow-[0_0_12px_rgba(192,132,252,0.8)]">
          <div className="w-2.5 h-2.5 rounded-full bg-white mb-0.5 shadow-[0_0_10px_#fff]" />
          <svg width="20" height="24" viewBox="0 0 20 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M10 24L0 0H20L10 24Z" fill="url(#pointer-grad)"/>
            <defs>
              <linearGradient id="pointer-grad" x1="10" y1="0" x2="10" y2="24" gradientUnits="userSpaceOnUse">
                <stop stopColor="#f472b6" /> 
                <stop offset="1" stopColor="#a855f7" /> 
              </linearGradient>
            </defs>
          </svg>
        </div>

        <div className="absolute inset-0 rounded-full pointer-events-none shadow-[inset_0_0_30px_rgba(0,0,0,0.7)] z-20" />

        <motion.div
          animate={controls}
          initial={{ rotate: currentRotationRef.current }} 
          className={`relative w-full h-full transition-all duration-700 ease-out 
            ${showLocalReveal ? 'scale-95 blur-[3px] opacity-40' : 'scale-100 blur-0 opacity-100'}
          `}
        >
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full rounded-full bg-slate-900"
            style={{
              boxShadow: "0 0 0 8px #0f172a, 0 20px 40px rgba(0,0,0,0.5)",
            }}
          />
        </motion.div>

        {/* Pre-Spin UI */}
        <AnimatePresence>
          {!hasStarted && (
            <motion.div 
              initial={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              transition={{ duration: 0.5 }}
              className="absolute inset-0 z-40 flex items-center justify-center rounded-full bg-slate-900/60 backdrop-blur-[2px] cursor-pointer"
              onClick={disabled ? undefined : handleStartClick}
            >
              <motion.div
                animate={{ opacity: [0.7, 1, 0.7], scale: [0.97, 1.03, 0.97] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                className="flex flex-col items-center gap-4"
              >
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center shadow-[0_0_40px_rgba(236,72,153,0.3)] border border-pink-500/30">
                  <motion.div
                    animate={{ rotate: [0, 10, -10, 0] }}
                    transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                    className="drop-shadow-[0_0_12px_rgba(255,255,255,0.4)] flex items-center justify-center"
                  >
                    <DiceIcon className="w-10 h-10 opacity-90" />
                  </motion.div>
                </div>
                <span className="font-bold text-lg text-white tracking-wider drop-shadow-md">
                  {t("wheel.preSpinText")}
                </span>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dramatic Reveal Overlay */}
        <AnimatePresence>
          {showLocalReveal && targetMenu && (
            <motion.div
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: "spring", bounce: 0.5, duration: 0.6 }}
              className="absolute inset-0 z-40 flex flex-col items-center justify-center pointer-events-none px-6"
            >
              <motion.span 
                initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }}
                className="text-xs font-bold text-pink-300 tracking-[0.2em] uppercase mb-2 drop-shadow-lg"
              >
                {t("wheel.revealPrefix",)}
              </motion.span>
              
              {/* 🌟 3 Lines Reveal UI */}
              <motion.div 
                initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }}
                className="flex flex-col items-center justify-center text-center text-white drop-shadow-[0_0_20px_rgba(192,132,252,0.9)]"
              >
                <span className="text-3xl sm:text-4xl font-extrabold leading-tight">
                  {targetMenu.name}
                </span>
                
                {language === "en" && targetMenu.engKaraokeMenuName && (
                  <span className="text-2xl sm:text-3xl font-bold opacity-90 mt-1 leading-tight">
                    {targetMenu.engKaraokeMenuName}
                  </span>
                )}
                
                {language === "en" && targetMenu.engMenuName && (
                  <span className="text-xl sm:text-2xl font-semibold opacity-80 leading-tight">
                    {targetMenu.engMenuName}
                  </span>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Premium Action Button */}
      <Button
        onClick={handleStartClick}
        disabled={isSpinning || disabled}
        size="lg"
        className="relative w-full h-16 rounded-2xl overflow-hidden group transition-transform active:scale-[0.98] disabled:opacity-60 disabled:hover:scale-100 disabled:cursor-not-allowed border-0"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 bg-[length:200%_auto] animate-gradient" />
        <div className="absolute inset-0 opacity-0 group-hover:opacity-20 transition-opacity bg-gradient-to-b from-white to-transparent" />
        
        <span className="relative z-10 text-xl font-bold text-white tracking-wide drop-shadow-sm flex items-center justify-center gap-2">
          {isSpinning ? (
            <>{t("wheel.spinning")}<span className="animate-pulse">...</span></>
          ) : disabled ? (
            <>{t("wheel.noMatches")}</>
          ) : (
            <>
              {t("wheel.spin")}
            </>
          )}
        </span>
      </Button>
    </div>
  );
}