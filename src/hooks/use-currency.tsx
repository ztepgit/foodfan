// src/hooks/use-currency.tsx
"use client";

import { useState, useEffect } from "react";
import { useI18n } from "@/src/i18n/context";

export function useCurrency() {
  const { language } = useI18n();
  
  // State สำหรับเก็บเรทเงินปัจจุบัน (ค่า Default คือ 35 เผื่อ API ล่ม)
  const [exchangeRate, setExchangeRate] = useState(35.0);

  // ดึงเรทเงินปัจจุบันแบบ Real-time ตอนโหลดแอป
  useEffect(() => {
    const fetchLiveRate = async () => {
      try {
        // ใช้ Free API อัปเดตเรท USD -> THB ล่าสุด
        const res = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
        const data = await res.json();
        if (data && data.rates && data.rates.THB) {
          setExchangeRate(data.rates.THB); // เช่น วันนี้อาจจะ 36.50
        }
      } catch (error) {
        console.error("ไม่สามารถดึงเรทเงินล่าสุดได้ ใช้ค่าเริ่มต้น 35", error);
      }
    };
    fetchLiveRate();
  }, []);

  const formatPrice = (thbAmount: number) => {
    // เช็คแบบยืดหยุ่น: ไม่ว่าจะเป็น 'en', 'en-US', หรือ 'en-GB' ก็ทำงานได้หมด
    const isEnglish = language.toLowerCase().includes("en");

    if (isEnglish) {
      // คำนวณเป็น USD ด้วยเรทปัจจุบัน
      const usdAmount = thbAmount / exchangeRate;
      
      // ใช้ Intl.NumberFormat เพื่อแปลงเป็นฟอร์แมตสากล (ไม่ต้องลง Library)
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 2, // ใส่ 2 เพื่อให้โชว์เศษสตางค์ (เช่น $42.85)
      }).format(usdAmount);
    }
    
    // สำหรับภาษาไทย
    return new Intl.NumberFormat("th-TH", {
      style: "currency",
      currency: "THB",
      maximumFractionDigits: 0, // เงินบาทปกติเราไม่ค่อยโชว์สตางค์ (เช่น ฿1,500)
    }).format(thbAmount);
  };

  return { formatPrice, currentRate: exchangeRate };
}