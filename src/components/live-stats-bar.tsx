"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, Zap, Users, TrendingUp } from "lucide-react";
import { useI18n } from "@/src/i18n/context";
import type { SiteStats } from "@/src/types";

// Simulated initial stats (in production, these would come from an API)
const INITIAL_STATS: SiteStats = {
  totalVisits: 124892,
  totalSpins: 89431,
  activeUsers: 47,
  todaySpins: 1284,
};

function AnimatedNumber({ value, duration = 1000 }: { value: number; duration?: number }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let startTime: number;
    let animationFrame: number;

    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);
      
      // Easing function for smooth animation
      const easeOut = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.floor(easeOut * value));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [value, duration]);

  return <span>{displayValue.toLocaleString()}</span>;
}

interface StatItemProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  suffix?: string;
  pulse?: boolean;
}

function StatItem({ icon, label, value, suffix, pulse }: StatItemProps) {
  return (
    <div className="flex items-center gap-2">
      <div className={`text-primary ${pulse ? "animate-pulse" : ""}`}>
        {icon}
      </div>
      <div className="flex flex-col">
        <span className="text-xs text-muted-foreground leading-none">{label}</span>
        <span className="text-sm font-semibold text-foreground leading-tight">
          <AnimatedNumber value={value} />
          {suffix}
        </span>
      </div>
    </div>
  );
}

export function LiveStatsBar() {
  const { t } = useI18n();
  const [stats, setStats] = useState<SiteStats>(INITIAL_STATS);
  const [isLive, setIsLive] = useState(true);

  // Simulate live updates
  useEffect(() => {
    const interval = setInterval(() => {
      setStats((prev) => ({
        ...prev,
        totalVisits: prev.totalVisits + Math.floor(Math.random() * 3),
        activeUsers: Math.max(20, prev.activeUsers + Math.floor(Math.random() * 5) - 2),
        todaySpins: prev.todaySpins + Math.floor(Math.random() * 2),
      }));
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative overflow-hidden rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm">
      {/* Subtle animated gradient background */}
      <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-secondary/5 to-accent/5 opacity-50" />
      
      <div className="relative flex items-center justify-between px-4 py-3">
        {/* Live indicator */}
        <div className="flex items-center gap-2">
          <div className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
          </div>
          <span className="text-xs font-medium text-green-600">{t("stats.live")}</span>
        </div>

        {/* Stats grid */}
        <div className="flex items-center gap-6 md:gap-8">
          <StatItem
            icon={<Eye className="h-4 w-4" />}
            label={t("stats.totalVisits")}
            value={stats.totalVisits}
          />
          <StatItem
            icon={<Zap className="h-4 w-4" />}
            label={t("stats.totalSpins")}
            value={stats.totalSpins}
          />
          <div className="hidden sm:block">
            <StatItem
              icon={<TrendingUp className="h-4 w-4" />}
              label={t("stats.today")}
              value={stats.todaySpins}
              suffix={` ${t("stats.spins")}`}
            />
          </div>
          <StatItem
            icon={<Users className="h-4 w-4" />}
            label={t("stats.onlineNow")}
            value={stats.activeUsers}
            pulse
          />
        </div>
      </div>
    </div>
  );
}
