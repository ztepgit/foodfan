import type { FoodNation } from "@/src/types";

export const FOOD_NATIONS: { value: FoodNation; label: string; flag?: string; color?: string }[] = [
  { value: "all", label: "All Cuisines" },
  { value: "thai", label: "Thai", flag: "🇹🇭", color: "#E84855" },
  { value: "japanese", label: "Japanese", flag: "🇯🇵", color: "#F9A620" },
  { value: "chinese", label: "Chinese", flag: "🇨🇳", color: "#2EC4B6" },
  { value: "italian", label: "Italian", flag: "🇮🇹", color: "#3185FC" },
  { value: "korean", label: "Korean", flag: "🇰🇷", color: "#E84855" },
  { value: "indian", label: "Indian", flag: "🇮🇳", color: "#F9A620" },
  { value: "mexican", label: "Mexican", flag: "🇲🇽", color: "#2EC4B6" },
  { value: "american", label: "American", flag: "🇺🇸", color: "#3185FC" },
  { value: "french", label: "French", flag: "🇫🇷", color: "#E84855" },
  { value: "vietnamese", label: "Vietnamese", flag: "🇻🇳", color: "#F9A620" },
];

// ลบ WHEEL_COLORS และ RESTAURANTS ออกทั้งหมดแล้ว เพราะดึงจาก DB แทน