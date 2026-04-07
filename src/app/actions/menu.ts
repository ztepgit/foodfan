// src/app/actions/menu.ts
"use server";

import { supabase } from "@/lib/supabase"; 
import type { Menu } from "@/src/types";
import { z } from "zod";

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
  nation: FoodNationSchema,
  category: z.string().nullable(), // 👈 1. เปลี่ยนจาก .nullish() เป็น .nullable()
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
      // 👈 2. ใช้ ?? null เพื่อการันตีว่าถ้าค่าไม่มี จะกลายเป็น null เสมอ (ไม่หลุดเป็น undefined)
      category: item.category ?? null, 
      priceMin: item.price_min,
      priceMax: item.price_max,
      isSpicy: item.is_spicy,
      isFast: item.is_fast,
      isSingleDish: item.is_single_dish,
      isBuffet: item.is_buffet,
    };

    return MenuSchema.parse(mappedObject);
  });

  return validatedData; 
}