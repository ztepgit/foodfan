// src/hooks/use-debounce.ts
import { useState, useEffect } from "react";

export function useDebounce<T>(value: T, delay: number): T {
  // สร้าง State เพื่อเก็บค่าที่ผ่านการหน่วงเวลาแล้ว
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    // ตั้งเวลาให้ทำการอัปเดต debouncedValue เมื่อครบกำหนด delay
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Cleanup function: 
    // ถ้ามีการพิมพ์ (value เปลี่ยน) หรือ delay เปลี่ยน "ก่อน" ที่จะครบเวลา
    // ให้ทำการยกเลิก (clearTimeout) ตัวเก่าทิ้ง เพื่อเริ่มนับเวลาใหม่
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]); // Effect จะทำงานใหม่เมื่อ value หรือ delay เปลี่ยนแปลง

  return debouncedValue;
}