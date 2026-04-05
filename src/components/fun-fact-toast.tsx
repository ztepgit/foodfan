"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lightbulb, X } from "lucide-react";
import { useI18n } from "@/src/i18n/context";

const FUN_FACT_KEYS = [
  "funFact.1",
  "funFact.2",
  "funFact.3",
  "funFact.4",
  "funFact.5",
  "funFact.6",
  "funFact.7",
  "funFact.8",
  "funFact.9",
  "funFact.10",
  "funFact.11",
  "funFact.12",
];

// Use deterministic fact selection to avoid hydration mismatch
function getFactIndex(seed: number): number {
  return seed % FUN_FACT_KEYS.length;
}

export function FunFactToast() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const [factIndex, setFactIndex] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Show first fact after 10 seconds
    const initialTimeout = setTimeout(() => {
      setFactIndex(0);
      setVisible(true);
    }, 10000);

    return () => clearTimeout(initialTimeout);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    // Show new facts every 45 seconds
    const interval = setInterval(() => {
      setFactIndex((prev) => (prev + 1) % FUN_FACT_KEYS.length);
      setVisible(true);
    }, 45000);

    return () => clearInterval(interval);
  }, [mounted]);

  // Auto-hide after 8 seconds
  useEffect(() => {
    if (!visible) return;
    
    const hideTimeout = setTimeout(() => {
      setVisible(false);
    }, 8000);

    return () => clearTimeout(hideTimeout);
  }, [visible, factIndex]);

  if (!mounted) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 50, x: "-50%" }}
          animate={{ opacity: 1, y: 0, x: "-50%" }}
          exit={{ opacity: 0, y: 50, x: "-50%" }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="fixed bottom-6 left-1/2 z-40 max-w-sm"
        >
          <div className="flex items-start gap-3 rounded-xl border border-secondary/30 bg-secondary/10 backdrop-blur-md px-4 py-3 shadow-lg">
            <div className="rounded-lg bg-secondary/20 p-2">
              <Lightbulb className="h-4 w-4 text-secondary" />
            </div>
            <div className="flex-1 pr-2">
              <p className="text-xs font-medium text-secondary mb-0.5">{t("funFact.title")}</p>
              <p className="text-sm text-foreground leading-relaxed">
                {t(FUN_FACT_KEYS[factIndex])}
              </p>
            </div>
            <button
              onClick={() => setVisible(false)}
              className="rounded-full p-1 text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              aria-label={t("funFact.dismiss")}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
