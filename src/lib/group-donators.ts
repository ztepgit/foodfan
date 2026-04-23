// src/lib/group-donators.ts
import type { TopSpender } from "@/src/store/donation-queue";

export function groupDonators(rawDonators: any[]): TopSpender[] {
  if (!rawDonators || !Array.isArray(rawDonators)) return [];

  const grouped = rawDonators.reduce((acc: Record<string, TopSpender>, donator) => {
    // 1. MUST use user_id (Ignore if invalid)
    const userId = donator.user_id || donator.userId;
    if (!userId) return acc;

    // 2. Safe Parsing
    const currentAmount = Number(donator.amount) || 0;
    const normalizedName = donator.name?.trim() || "Anonymous";
    
    // Fallback timestamp logic
    const currentTimestamp = donator.created_at || donator.createdAt;
    const currentDate = new Date(currentTimestamp);
    const validDateStr = isNaN(currentDate.getTime()) 
      ? new Date(0).toISOString() 
      : currentTimestamp;

    const current = acc[userId];

    if (!current) {
      acc[userId] = {
        id: userId,
        userId: userId,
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

    // Deterministic Tie-Breaker (If timestamps match, rely on lexical order of user_id)
    if (newTime > oldTime || (newTime === oldTime && userId > current.userId)) {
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

  // 5. Final Sorting (Desc totalAmount -> Desc Timestamp -> Asc userId)
  return Object.values(grouped).sort((a, b) => {
    if (b.totalAmount !== a.totalAmount) return b.totalAmount - a.totalAmount;
    
    const timeA = new Date(a.lastDonatedAt).getTime();
    const timeB = new Date(b.lastDonatedAt).getTime();
    if (timeB !== timeA) return timeB - timeA;

    return a.userId.localeCompare(b.userId);
  });
}