// src/lib/search-donators.ts
"use server"

import { db } from "@/src/db";
import { payments, users } from "@/src/db/schema";
import { desc, sql, ilike, eq } from "drizzle-orm";

export async function searchDonators(query: string) {
  if (!query || query.length < 2) return [];

  // 1. รวมยอดจาก payments ที่ verified แล้ว และดึงชื่อจาก users
  const aggregated = db
    .select({
      userId: payments.userId,
      name: sql<string>`COALESCE(${users.name}, 'Anonymous')`.as('name'),
      avatarUrl: users.avatarUrl,
      emoji: users.emoji,
      totalAmount: sql<number>`CAST(SUM(${payments.amount}) AS FLOAT)`.as('total_amount'),
    })
    .from(payments)
    .leftJoin(users, eq(payments.userId, users.id)) // 🌟 JOIN กับตาราง users
    .where(eq(payments.status, 'verified')) // 🌟 เอาเฉพาะที่โดเนทสำเร็จ
    .groupBy(payments.userId, users.name, users.avatarUrl, users.emoji)
    .as('aggregated');

  // 2. จัดอันดับ (Global Rank) ด้วย DENSE_RANK อิงจากยอดรวมทั้งเซิร์ฟเวอร์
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

  // 3. ค้นหาชื่อจากข้อมูลที่ถูกจัดอันดับโลกเรียบร้อยแล้ว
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