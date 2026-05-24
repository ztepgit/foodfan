//src/components/ads/banner-ad.tsx
//change ads every 2 minutes.
"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { useI18n } from "@/src/i18n/context";

interface BannerAdProps {
  position?: "top" | "middle" | "bottom";
}

const BANNER_ADS = [
  {
    id: "b1",
    headline: "Craving something delicious?",
    subtext: "Get $10 off your first delivery order",
    cta: "Claim Offer",
    bgGradient: "from-primary/10 via-secondary/10 to-accent/10",
    sponsor: "DeliverEats",
  },
  {
    id: "b2",
    headline: "Host the perfect dinner party",
    subtext: "Premium ingredients delivered to your door",
    cta: "Shop Fresh",
    bgGradient: "from-accent/10 via-primary/10 to-secondary/10",
    sponsor: "FreshMart",
  },
];

export function BannerAd({ position = "middle" }: BannerAdProps) {
  const { t } = useI18n();
  const [dismissed, setDismissed] = useState(false);
  const adIndex = Math.floor(Date.now() / 120000) % BANNER_ADS.length;
  const ad = BANNER_ADS[adIndex];

  if (dismissed) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: "auto" }}
        exit={{ opacity: 0, height: 0 }}
        className="w-full"
      >
        <div className={`relative rounded-xl bg-gradient-to-r ${ad.bgGradient} border border-border/50 overflow-hidden`}>
          {/* Subtle pattern overlay */}
          <div className="absolute inset-0 opacity-5">
            <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <pattern id="dots" x="0" y="0" width="10" height="10" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill="currentColor" />
              </pattern>
              <rect width="100" height="100" fill="url(#dots)" />
            </svg>
          </div>
          
          <div className="relative flex items-center justify-between px-4 py-3 md:px-6 md:py-4">
            {/* Ad label */}
            <div className="absolute top-2 left-2 md:top-3 md:left-4">
              <span className="text-[9px] uppercase tracking-wider text-muted-foreground/70 font-medium">
                Ad by {ad.sponsor}
              </span>
            </div>
            
            {/* Close button */}
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-1 right-1 h-6 w-6 text-muted-foreground/50 hover:text-muted-foreground hover:bg-transparent"
              onClick={() => setDismissed(true)}
            >
              <X className="h-3 w-3" />
              <span className="sr-only">{t("ad.close")}</span>
            </Button>
            
            {/* Content */}
            <div className="flex-1 pt-4 md:pt-2">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <div>
                  <h3 className="text-sm md:text-base font-semibold text-foreground">
                    {ad.headline}
                  </h3>
                  <p className="text-xs md:text-sm text-muted-foreground">
                    {ad.subtext}
                  </p>
                </div>
                
                <Button
                  size="sm"
                  className="w-fit text-xs md:text-sm shrink-0"
                  onClick={(e) => e.preventDefault()}
                >
                  {ad.cta}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
