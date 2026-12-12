// src/lib/search-donators.ts
"use server"

import { db } from "@/src/db";
import { payments, users, userProfiles } from "@/src/db/schema";
import { desc, sql, ilike, eq } from "drizzle-orm";

export type DonatorSearchType = "name" | "id";

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

export async function searchDonators(
  query: string,
  type: DonatorSearchType = "name",
) {
  const trimmed = query.trim();
  const normalizedQuery =
    type === "id" ? trimmed.replace(/^@+/, "").trim() : trimmed;

  if (!normalizedQuery || normalizedQuery.length < 2) return [];

  const escapedPattern = `%${escapeLikePattern(normalizedQuery)}%`;

  // 1. รวมยอดจาก payments ที่ verified แล้ว พร้อมดึงชื่อจาก users และ foodfanId จาก userProfiles
  const aggregated = db
    .select({
      userId: payments.userId,
      name: sql<string>`COALESCE(${users.name}, 'Anonymous')`.as("name"),
      foodfanId: userProfiles.foodfanId,
      avatarUrl: users.avatarUrl,
      emoji: users.emoji,
      totalAmount: sql<number>`CAST(SUM(${payments.amount}) AS FLOAT)`.as(
        "total_amount",
      ),
    })
    .from(payments)
    .leftJoin(users, eq(payments.userId, users.id))
    .leftJoin(userProfiles, eq(payments.userId, userProfiles.userId))
    .where(eq(payments.status, "verified"))
    .groupBy(
      payments.userId,
      users.name,
      users.avatarUrl,
      users.emoji,
      userProfiles.foodfanId,
    )
    .as("aggregated");

  // 2. จัดอันดับ (Global Rank) ด้วย DENSE_RANK อิงจากยอดรวมทั้งเซิร์ฟเวอร์
  const ranked = db
    .select({
      userId: aggregated.userId,
      name: aggregated.name,
      foodfanId: aggregated.foodfanId,
      avatarUrl: aggregated.avatarUrl,
      emoji: aggregated.emoji,
      totalAmount: aggregated.totalAmount,
      rank: sql<number>`CAST(DENSE_RANK() OVER (ORDER BY ${aggregated.totalAmount} DESC) AS INTEGER)`.as(
        "rank",
      ),
    })
    .from(aggregated)
    .as("ranked");

  // 3. กรองข้อมูลตามประเภทที่เลือก (ค้นหาด้วย ID หรือ ค้นหาด้วยชื่อ)
  const searchCondition =
    type === "id"
      ? ilike(ranked.foodfanId, escapedPattern)
      : ilike(ranked.name, escapedPattern);

  const results = await db
    .select()
    .from(ranked)
    .where(searchCondition)
    .orderBy(desc(ranked.totalAmount))
    .limit(20);

  // 4. Map ข้อมูลส่งกลับให้ Frontend พร้อม foodfanId
  return results.map((row) => ({
    id: row.userId || `fake_${row.name}`,
    userId: row.userId,
    name: row.name || "Anonymous",
    foodfanId: row.foodfanId ?? null,
    avatarUrl: row.avatarUrl,
    emoji: row.emoji,
    totalAmount: row.totalAmount,
    rank: row.rank,
  }));
}