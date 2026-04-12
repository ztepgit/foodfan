// src/app/actions/donations.ts
"use server"

import { supabase } from "@/lib/supabase"
import { revalidatePath } from "next/cache"

export async function verifyAndSaveDonation(name: string, amount: number) {
  // 🌟 Mock การตรวจสอบสลิป (รอ 2 วินาที)
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // บันทึกลงตาราง donators
  const { error } = await supabase
    .from('donators')
    .insert({
      name,
      amount,
      created_at: new Date().toISOString()
    });

  if (error) return { success: false, error: error.message };

  revalidatePath('/');
  return { success: true };
}