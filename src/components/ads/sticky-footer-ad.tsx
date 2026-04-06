"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { useI18n } from "@/src/i18n/context";

export function StickyFooterAd() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  // Show after user has been on page for 5 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!dismissed) setVisible(true);
    }, 5000);
    return () => clearTimeout(timer);
  }, [dismissed]);

  const handleDismiss = () => {
    setVisible(false);
    setDismissed(true);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="fixed bottom-0 left-0 right-0 z-40 p-3 md:p-4"
        >
          <div className="mx-auto max-w-4xl">
            <div className="relative bg-card/95 backdrop-blur-md border border-border shadow-lg rounded-xl overflow-hidden">
              {/* Gradient accent line */}
              <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-primary via-secondary to-accent" />
              
              <div className="flex items-center gap-3 md:gap-4 px-4 py-3">
                {/* Icon */}
                <div className="hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <Sparkles className="h-5 w-5 text-primary" />
                </div>
                
                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-[9px] uppercase tracking-wider text-muted-foreground/60 font-medium">
                      {t("ad.sponsored")}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-foreground truncate">
                    Unlock Premium Features
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    Save favorites, get personalized picks, and more
                  </p>
                </div>
                
                {/* CTA */}
                <Button
                  size="sm"
                  className="shrink-0 text-xs"
                  onClick={(e) => e.preventDefault()}
                >
                  Try Free
                </Button>
                
                {/* Close */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0 text-muted-foreground/50 hover:text-muted-foreground"
                  onClick={handleDismiss}
                >
                  <X className="h-4 w-4" />
                  <span className="sr-only">{t("ad.close")}</span>
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
