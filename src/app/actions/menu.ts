// src/app/actions/menu.ts
"use server";

import { supabase } from "@/lib/supabase"; 
import { db } from "@/src/db";
import { menus } from "@/src/db/schema";
import { and, eq, not } from "drizzle-orm";
import type { Menu, FilterState } from "@/src/types";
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
  name: z.string().min(1),
  engKaraokeMenuName: z.string().nullable().optional(), 
  engMenuName: z.string().nullable().optional(),
  nation: FoodNationSchema,
  category: z.string().nullable(), // 👈 ใช้ .nullable() รองรับค่าว่าง
  priceMin: z.number().min(0),
  priceMax: z.number().min(0),
  isSpicy: z.boolean(),
  isFast: z.boolean(),
  isSingleDish: z.boolean(),
  isBuffet: z.boolean(),
  // 🌟 เพิ่ม 4 ฟิลด์ใหม่ที่เพิ่งสร้าง
  isClean: z.boolean(),
  isVegetarian: z.boolean(),
  isVegan: z.boolean(),
  isVeganJ: z.boolean(),
});

// ==========================================
// 1. ฟังก์ชันโหลดข้อมูลทั้งหมดตอนเริ่มต้น (ด้วย Supabase Client)
// ==========================================
export async function getInitialMenus(): Promise<Menu[]> {
  const { data, error } = await supabase.from('menus').select('*');
  
  if (error) throw new Error(error.message);
  if (!data) return [];

  const validatedData = data.map((item: any) => {
    const mappedObject = {
      id: String(item.id),
      name: item.name,
      engKaraokeMenuName: item.eng_karaoke_menu_name ?? null, 
      engMenuName: item.eng_menu_name ?? null,
      nation: item.nation,
      category: item.category ?? null, // 👈 ใช้ ?? null 
      priceMin: item.price_min,
      priceMax: item.price_max,
      isSpicy: item.is_spicy,
      isFast: item.is_fast,
      isSingleDish: item.is_single_dish,
      isBuffet: item.is_buffet,
      // 🌟 ดึงค่า 4 ฟิลด์ใหม่ (ใช้ ?? false เพื่อป้องกันค่า null หลุดมาตอนเริ่มแรก)
      isClean: item.is_clean ?? false,
      isVegetarian: item.is_vegetarian ?? false,
      isVegan: item.is_vegan ?? false,
      isVeganJ: item.is_vegan_j ?? false,
    };

    return MenuSchema.parse(mappedObject);
  });

  return validatedData; 
}

// ==========================================
// 2. ฟังก์ชันกรองข้อมูลฝั่งเซิร์ฟเวอร์ (ด้วย Drizzle ORM)
// ==========================================
export async function getFilteredMenus(filters: FilterState) {
  const conditions = [];

  // 🌍 สัญชาติ
  if (filters.nation && filters.nation !== 'all') {
    conditions.push(eq(menus.nation, filters.nation));
  }

  // 🥩 บุฟเฟ่ต์
  if (filters.buffet === 'buffet') conditions.push(eq(menus.isBuffet, true));
  if (filters.buffet === 'non-buffet') conditions.push(eq(menus.isBuffet, false));

  // 🌶️ ความเผ็ด
  if (filters.spicy === 'spicy') conditions.push(eq(menus.isSpicy, true));
  if (filters.spicy === 'not_spicy') conditions.push(eq(menus.isSpicy, false));

  // ⚡ ความเร็ว
  if (filters.speed === 'fast') conditions.push(eq(menus.isFast, true));
  if (filters.speed === 'slow') conditions.push(eq(menus.isFast, false));

  // 🍽️ รูปแบบการทาน
  if (filters.type === 'single_dish') conditions.push(eq(menus.isSingleDish, true));
  if (filters.type === 'shared') conditions.push(eq(menus.isSingleDish, false));

  // ☕ หมวดหมู่ (จริงจัง/ของว่าง)
  if (filters.snack === 'snack') conditions.push(eq(menus.category, 'ของว่าง'));
  if (filters.snack === 'main') conditions.push(not(eq(menus.category, 'ของว่าง')));

  // 🍨 ประเภทอาหาร (คาว/หวาน)
  if (filters.dessert === 'dessert') conditions.push(eq(menus.category, 'ของหวาน'));
  if (filters.dessert === 'savory') conditions.push(not(eq(menus.category, 'ของหวาน')));

  // 🥗 อาหารคลีน
  if (filters.clean === 'clean') conditions.push(eq(menus.isClean, true));
  if (filters.clean === 'not_clean') conditions.push(eq(menus.isClean, false));

  // 🥕 มังสวิรัติ
  if (filters.vegetarian === 'vegetarian') conditions.push(eq(menus.isVegetarian, true));
  if (filters.vegetarian === 'not_vegetarian') conditions.push(eq(menus.isVegetarian, false));

  // 🌱 วีแกน
  if (filters.vegan === 'vegan') conditions.push(eq(menus.isVegan, true));
  if (filters.vegan === 'not_vegan') conditions.push(eq(menus.isVegan, false));

  // 🧘 อาหารเจ
  if (filters.veganJ === 'vegan_j') conditions.push(eq(menus.isVeganJ, true));
  if (filters.veganJ === 'not_vegan_j') conditions.push(eq(menus.isVeganJ, false));

  // 💰 หมายเหตุ: สำหรับ priceRange หากมี logic กรองราคา สามารถแทรกเงื่อนไขเพิ่มได้ตรงนี้
  // เช่น if (filters.priceRange === '100-300') conditions.push(and(gte(menus.priceMin, 100), lte(menus.priceMax, 300)));

  // ส่ง Query เข้า Database พร้อมเงื่อนไขทั้งหมด
  const data = await db
    .select()
    .from(menus)
    .where(conditions.length > 0 ? and(...conditions) : undefined);
    
  return data;
}