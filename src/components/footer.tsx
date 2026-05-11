"use client";

import Link from "next/link";
import { useCookieStore } from "@/src/store/useCookieStore";

export function Footer() {
  // 🌟 เรียก action เปิด Modal จาก Zustand โดยตรงเลย (Single Source of Truth)
  const openSettings = useCookieStore(state => state.openSettings);

  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-12 border-t border-border/50 pt-8 pb-4 flex flex-col items-center justify-center gap-3">
      <div className="flex items-center justify-center gap-3 text-sm text-muted-foreground">
        <Link 
          href="/privacy-policy" 
          className="hover:text-primary transition-colors underline-offset-4 hover:underline"
        >
          นโยบายความเป็นส่วนตัว
        </Link>
        <span className="w-1 h-1 rounded-full bg-border" />
        <button 
          type="button"
          onClick={openSettings} 
          className="hover:text-primary transition-colors underline-offset-4 hover:underline"
        >
          ตั้งค่าคุกกี้
        </button>
      </div>
      <p className="text-xs text-muted-foreground/50 font-medium">
        © {currentYear} FoodFann. All rights reserved.
      </p>
    </footer>
  );
}