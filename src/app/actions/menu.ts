// src/app/actions/menu.ts
"use server";

import { supabase } from "@/lib/supabase"; 
import type { Menu } from "@/src/types";
import { z } from "zod";

// 🌟 1. กำหนด Zod Enum ให้ตรงกับ FoodNation type ที่อยู่ใน src/types.ts
const FoodNationSchema = z.enum([
  "all",
  "thai",
  "japanese",
  "chinese",
  "italian",
  "korean",
  "indian",
  "mexican",
  "american",
  "french",
  "vietnamese"
]);

const MenuSchema = z.object({
  id: z.string(),
  name: z.string(),
  nation: FoodNationSchema, // 👈 2. เปลี่ยนตรงนี้มาใช้ FoodNationSchema
  category: z.string().nullish(),
  priceMin: z.number(),
  priceMax: z.number(),
  isSpicy: z.boolean(),
  isFast: z.boolean(),
  isSingleDish: z.boolean(),
  isBuffet: z.boolean(),
});

export async function getInitialMenus(): Promise<Menu[]> {
  const { data, error } = await supabase.from('menus').select('*');
  
  if (error) throw new Error(error.message);
  if (!data) return [];

  const validatedData = data.map((item: any) => {
    const mappedObject = {
      id: String(item.id),
      name: item.name,
      nation: item.nation,
      category: item.category,
      priceMin: item.price_min,
      priceMax: item.price_max,
      isSpicy: item.is_spicy,
      isFast: item.is_fast,
      isSingleDish: item.is_single_dish,
      isBuffet: item.is_buffet,
    };

    return MenuSchema.parse(mappedObject);
  });

  // 🌟 3. ตอนนี้ TypeScript จะยอมรับว่า Array นี้เป็น Menu[] แล้ว
  return validatedData; 
}