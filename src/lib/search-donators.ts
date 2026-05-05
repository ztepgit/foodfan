// src/lib/search-donators.ts
"use server"

import { db } from "@/src/db";
import { donators } from "@/src/db/schema";
import { desc, sql, ilike } from "drizzle-orm";

// 🌟 เปลี่ยนมารับแค่ query ไม่ต้องรับ supabase client แล้ว
export async function searchDonators(query: string) {
  // เช็ค length ขั้นต่ำเหมือนที่คุณเขียนไว้
  if (!query || query.length < 2) return [];

  // 1. Subquery ชั้นที่ 1: รวมยอดโดเนทของทุกคนในระบบ (GROUP + SUM)
  // นำ userId เข้ามา Group ด้วยเพื่อรองรับคนที่มีไอดี และคนที่ไม่มี (Guest/Fake)
  const aggregated = db
    .select({
      userId: donators.userId,
      name: donators.name,
      avatarUrl: donators.avatarUrl,
      emoji: donators.emoji,
      totalAmount: sql<number>`CAST(SUM(${donators.amount}) AS FLOAT)`.as('total_amount'),
    })
    .from(donators)
    .groupBy(donators.userId, donators.name, donators.avatarUrl, donators.emoji)
    .as('aggregated');

  // 2. Subquery ชั้นที่ 2: จัดอันดับ (Global Rank) ด้วย DENSE_RANK
  const ranked = db
    .select({
      userId: aggregated.userId,
      name: aggregated.name,
      avatarUrl: aggregated.avatarUrl,
      emoji: aggregated.emoji,
      totalAmount: aggregated.totalAmount,
      rank: sql<number>`CAST(DENSE_RANK() OVER (ORDER BY ${aggregated.totalAmount} DESC) AS INTEGER)`.as('rank'),
    })
    .from(aggregated)
    .as('ranked');

  // 3. Query ชั้นนอกสุด: ค้นหาชื่อจากข้อมูลที่ถูกจัดอันดับโลกเรียบร้อยแล้ว
  const results = await db
    .select()
    .from(ranked)
    .where(ilike(ranked.name, `%${query}%`)) // ค้นหาแบบ Case-insensitive
    .orderBy(desc(ranked.totalAmount))
    .limit(20);

  // 4. ✅ Map ข้อมูลให้หน้าตาตรงกับที่คุณเขียนไว้เดิม เพื่อให้ Frontend ทำงานได้ปกติ
  return results.map((row) => ({
    // 🌟 ใช้ uniqueKey เหมือนตอนทำ Hall of Fame เพื่อรองรับ Fake Data (ที่ไม่มี user_id)
    id: row.userId || `fake_${row.name}`,
    userId: row.userId,
    name: row.name || "Anonymous",
    avatarUrl: row.avatarUrl,
    emoji: row.emoji, // ส่ง emoji ไปแสดงผลด้วย
    totalAmount: row.totalAmount,
    rank: row.rank, // ✅ ส่ง rank ระดับโลกที่ถูกต้องกลับไปให้ UI
  }));
}