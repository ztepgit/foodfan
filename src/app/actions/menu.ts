"use server";
import { supabase } from "@/lib/supabase"; // สมมติว่าตั้งค่า Service Role ไว้แล้ว
import type { Menu } from "@/src/types";

export async function getInitialMenus(): Promise<Menu[]> {
  // ดึงทั้งหมดมาก่อน (500 records ถือว่าเล็กมากสำหรับ JSON payload)
  // การทำ Filtering เรายกไปให้ Zustand จัดการบน Client เพื่อความเร็ว (0ms latency ตอนกดสปิน)
  const { data, error } = await supabase.from('menus').select('*');
  if (error) throw new Error(error.message);
  return data as Menu[];
}