"use server";
import { supabase } from "@/lib/supabase"; // สมมติว่าตั้งค่า Service Role ไว้แล้ว
import type { Menu } from "@/src/types";

export async function getInitialMenus(): Promise<Menu[]> {
  // ดึงทั้งหมดมาก่อน (500 records ถือว่าเล็กมากสำหรับ JSON payload)
  // การทำ Filtering เรายกไปให้ Zustand จัดการบน Client เพื่อความเร็ว (0ms latency ตอนกดสปิน)
  const { data, error } = await supabase.from('menus').select('*');
  if (error) throw new Error(error.message);
  // 🌟 แมปปิ้งข้อมูลจาก DB (snake_case) ให้ตรงกับ Type ฝั่ง Frontend (camelCase)
  const mappedData = data.map((item: any) => ({
    id: item.id,
    name: item.name,
    nation: item.nation,
    category: item.category,
    priceMin: item.price_min,         // 👈 แปลงชื่อตรงนี้
    priceMax: item.price_max,         // 👈 แปลงชื่อตรงนี้
    isSpicy: item.is_spicy,           // 👈 สำคัญ: ให้ระบบ Filter เผ็ดทำงานได้
    isFast: item.is_fast,             // 👈 สำคัญ: ให้ระบบ Filter ความเร็วทำงานได้
    isSingleDish: item.is_single_dish,// 👈 สำคัญ: ให้ระบบ Filter จานเดียวทำงานได้
    isBuffet: item.is_buffet,         // 👈 สำคัญ: ให้ระบบ Filter บุฟเฟ่ต์ทำงานได้
  }));

  return mappedData as Menu[];
}