// src/lib/group-donators.ts
import type { Donator } from "@/src/types";

export interface GroupedDonator {
  userId: string;
  name: string;
  totalAmount: number;
  avatarUrl?: string | null;
  lastDonatedAt: string;
}

export function groupDonators(donators: Donator[]): GroupedDonator[] {
  const grouped = donators.reduce((acc: Record<string, GroupedDonator>, donator: Donator) => {
    // 1. MUST have userId to group properly
    if (!donator.userId) return acc;
    
    const current = acc[donator.userId];

    if (!current) {
      acc[donator.userId] = {
        userId: donator.userId,
        name: donator.name,
        totalAmount: Number(donator.amount || 0),
        avatarUrl: donator.avatarUrl,
        lastDonatedAt: donator.createdAt,
      };
      return acc;
    }

    // 2. Sum amounts
    current.totalAmount += Number(donator.amount || 0);

    // 3. Keep latest profile data based on createdAt timestamp
    const isNewer = new Date(donator.createdAt) > new Date(current.lastDonatedAt);
    if (isNewer) {
      current.lastDonatedAt = donator.createdAt;
      current.name = donator.name;
      current.avatarUrl = donator.avatarUrl;
    }

    return acc;
  }, {});

  // 4. Sort descending by total amount
  return Object.values(grouped).sort((a, b) => b.totalAmount - a.totalAmount);
}