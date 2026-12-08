// src/lib/group-donators.ts
import type { TopSpender } from "@/src/store/donation-queue";

export function groupDonators(rawDonators: any[]): TopSpender[] {
  if (!rawDonators || !Array.isArray(rawDonators)) return [];

  const grouped = rawDonators.reduce((acc: Record<string, TopSpender>, donator) => {
    // 1. Safe Parsing
    const currentAmount = Number(donator.amount) || 0;
    const normalizedName = donator.name?.trim() || "Anonymous";
    
    // 🔥 แก้ไข: ใช้ userId ก่อน ถ้าไม่มี (คือ Fake Seed) ให้ใช้ name แทนเป็น Key หลัก
    const uniqueKey = donator.user_id || donator.userId || `fake_${normalizedName}`;

    // Fallback timestamp logic
    const currentTimestamp = donator.created_at || donator.createdAt;
    const currentDate = new Date(currentTimestamp);
    const validDateStr = isNaN(currentDate.getTime()) 
      ? new Date(0).toISOString() 
      : currentTimestamp;

    const current = acc[uniqueKey];

    if (!current) {
      acc[uniqueKey] = {
        id: uniqueKey, // ใช้ uniqueKey เป็น ID ในกรณีที่ไม่มี userId
        userId: donator.user_id || donator.userId || null, // เก็บค่าเดิมไว้
        name: normalizedName,
        totalAmount: currentAmount,
        avatarUrl: donator.avatar_url || donator.avatarUrl,
        lastDonatedAt: validDateStr,
      };
      return acc;
    }

    // 3. Accumulate sum
    current.totalAmount += currentAmount;

    // 4. Update Profile Info based strictly on latest valid timestamp
    const newTime = new Date(validDateStr).getTime();
    const oldTime = new Date(current.lastDonatedAt).getTime();

    // Deterministic Tie-Breaker
    if (newTime > oldTime || (newTime === oldTime && uniqueKey > current.id)) {
      current.lastDonatedAt = validDateStr;

      if (normalizedName !== "Anonymous") {
        current.name = normalizedName;
      }

      const incomingAvatar = donator.avatar_url || donator.avatarUrl;
      if (incomingAvatar) {
        current.avatarUrl = incomingAvatar;
      }
    }

    return acc;
  }, {});

  // 5. Final Sorting (Desc totalAmount -> Desc Timestamp -> Asc ID)
  return Object.values(grouped).sort((a, b) => {
    if (b.totalAmount !== a.totalAmount) return b.totalAmount - a.totalAmount;
    
    const timeA = new Date(a.lastDonatedAt).getTime();
    const timeB = new Date(b.lastDonatedAt).getTime();
    if (timeB !== timeA) return timeB - timeA;

    return a.id.localeCompare(b.id);
  });
}