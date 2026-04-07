// src/hooks/use-currency.tsx
"use client";

import { useI18n } from "@/src/i18n/context";

// ตั้งเรทเงินคร่าวๆ (เช่น 1 USD = 35 THB)
const THB_TO_USD_RATE = 35; 

export function useCurrency() {
  const { language } = useI18n();

  const formatPrice = (thbAmount: number) => {
    if (language === "en") {
      const usdAmount = thbAmount / THB_TO_USD_RATE;
      // ถ้าหารลงตัวให้แสดงเลขปกติ ถ้ามีเศษให้แสดงทศนิยม 2 ตำแหน่ง
      const formattedUSD = Number.isInteger(usdAmount) 
        ? usdAmount.toString() 
        : usdAmount.toFixed(2);
        
      return `$${formattedUSD}`;
    }
    
    // ถ้าเป็นภาษาไทย หรืออื่นๆ ให้คืนค่าเป็นบาทปกติ
    return `฿${thbAmount}`;
  };

  return { formatPrice };
}