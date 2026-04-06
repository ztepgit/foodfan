// src/components/magic-wheel.tsx
"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { motion, useAnimation } from "framer-motion";
import { Button } from "@/src/components/ui/button";
import { useI18n } from "@/src/i18n/context";
import type { Menu } from "@/src/types"; // 👈 เปลี่ยนมาใช้แค่ Menu

const WHEEL_COLORS = [
  "#E84855",
  "#F9A620",
  "#2EC4B6",
  "#3185FC",
];

interface MagicWheelProps {
  menus: Menu[];
  targetMenu?: Menu | null; // เป้าหมายที่ถูกสุ่มมาจาก Zustand
  onSpinComplete: () => void; // ส่งสัญญาณกลับเมื่อวงล้อหมุนเสร็จ
  isSpinning: boolean;
  onSpinStart: () => void;
}

export function MagicWheel({
  menus,
  targetMenu,
  onSpinComplete,
  isSpinning,
  onSpinStart,
}: MagicWheelProps) {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controls = useAnimation();
  const [rotation, setRotation] = useState(0);
  const currentRotationRef = useRef(0);

  const segmentCount = menus.length;
  const segmentAngle = segmentCount > 0 ? 360 / segmentCount : 360;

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

    if (segmentCount === 0) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fillStyle = "#e5e5e5";
      ctx.fill();
      ctx.font = `600 ${displaySize * 0.045}px sans-serif`;
      ctx.fillStyle = "#888";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(t("wheel.noMatchesText"), centerX, centerY);
      return;
    }

    const anglePerSegment = (Math.PI * 2) / segmentCount;

    for (let i = 0; i < segmentCount; i++) {
      const startAngle = i * anglePerSegment;
      const endAngle = startAngle + anglePerSegment;

      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();

      ctx.fillStyle = WHEEL_COLORS[i % WHEEL_COLORS.length];
      ctx.fill();

      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Text
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(startAngle + anglePerSegment / 2);

      ctx.fillStyle = "#ffffff";
      const fontSize = Math.max(
        10,
        Math.min(16, (radius * 0.9) / (segmentCount * 0.35))
      );
      ctx.font = `600 ${fontSize}px sans-serif`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";

      const text = menus[i].name;
      const maxWidth = radius * 0.7;
      let displayText = text;
      if (ctx.measureText(text).width > maxWidth) {
        while (
          ctx.measureText(displayText + "...").width > maxWidth &&
          displayText.length > 0
        ) {
          displayText = displayText.slice(0, -1);
        }
        displayText += "...";
      }

      ctx.fillText(displayText, radius * 0.88, 0);
      ctx.restore();
    }

    // Center circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 0.12, 0, Math.PI * 2);
    ctx.fillStyle = "#1a1a2e";
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.stroke();
  }, [menus, segmentCount, t]);

  useEffect(() => {
    drawWheel();
    const handleResize = () => drawWheel();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [drawWheel]);

  // 🌟 จุดที่มีการเปลี่ยนแปลง: ย้ายลอจิกการหมุนมาไว้ใน useEffect 
  // เพื่อให้มันหมุน "หลังจาก" ที่ Zustand สุ่มเป้าหมายมาให้เสร็จแล้ว
  useEffect(() => {
    const spinWheel = async () => {
      if (!isSpinning || !targetMenu || segmentCount === 0) return;

      // หาตำแหน่งของเมนูที่ Zustand สุ่มมาได้
      const winnerIndex = menus.findIndex((m) => m.id === targetMenu.id);
      if (winnerIndex === -1) {
        onSpinComplete(); // ถ้าหาไม่เจอให้จบการหมุน
        return;
      }

      const winnerCenterAngle = winnerIndex * segmentAngle + segmentAngle / 2;
      
      let targetAngle = 270 - winnerCenterAngle;
      while (targetAngle < 0) targetAngle += 360;
      
      const fullSpins = 5 + Math.floor(Math.random() * 3);
      const currentNormalized = currentRotationRef.current % 360;
      
      let additionalRotation = targetAngle - currentNormalized;
      while (additionalRotation < 0) additionalRotation += 360;
      
      const totalRotation = currentRotationRef.current + fullSpins * 360 + additionalRotation;

      await controls.start({
        rotate: totalRotation,
        transition: {
          duration: 4 + Math.random() * 2,
          ease: [0.2, 0.85, 0.3, 1],
        },
      });

      currentRotationRef.current = totalRotation;
      setRotation(totalRotation);
      
      // เมื่ออนิเมชั่นจบ ให้ส่งสัญญาณบอกหน้าหลัก
      onSpinComplete();
    };

    spinWheel();
  }, [isSpinning, targetMenu]); // ดักจับการเปลี่ยนแปลงของ isSpinning และ targetMenu

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative">
        {/* Pointer */}
        <div className="absolute -top-3 left-1/2 z-10 -translate-x-1/2">
          <div
            className="h-0 w-0"
            style={{
              borderLeft: "14px solid transparent",
              borderRight: "14px solid transparent",
              borderTop: "28px solid #1a1a2e",
              filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.3))",
            }}
          />
        </div>

        {/* Wheel */}
        <motion.div
          animate={controls}
          style={{ rotate: rotation }}
          className="relative"
        >
          <canvas
            ref={canvasRef}
            className="h-[280px] w-[280px] sm:h-[340px] sm:w-[340px] md:h-[400px] md:w-[400px] rounded-full"
            style={{
              boxShadow:
                "0 0 0 6px #1a1a2e, 0 0 0 10px rgba(232,72,85,0.3), 0 8px 32px rgba(0,0,0,0.25)",
            }}
          />
        </motion.div>
      </div>

      <Button
        onClick={onSpinStart} // 👈 ปุ่มทำหน้าที่แค่ร้องขอการเริ่มหมุน
        disabled={isSpinning || segmentCount === 0}
        size="lg"
        className="bg-primary text-primary-foreground hover:bg-primary/90 px-10 py-6 text-lg font-semibold shadow-lg transition-transform hover:scale-105 active:scale-95 disabled:opacity-50"
      >
        {isSpinning ? t("wheel.spinning") : segmentCount === 0 ? t("wheel.noMatches") : t("wheel.spin")}
      </Button>
    </div>
  );
}