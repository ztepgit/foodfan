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
  if (!donators || !Array.isArray(donators)) return [];

  const grouped = donators.reduce((acc: Record<string, GroupedDonator>, donator) => {
    // 1. Stable Grouping Key (Fallback to normalized name if no userId)
    const normalizedName = donator.name?.trim() || "Anonymous";
    const key = donator.userId || normalizedName.toLowerCase();
    
    // 2. Safe amount parsing
    const currentAmount = typeof donator.amount === 'number' 
      ? donator.amount 
      : parseFloat(donator.amount as unknown as string) || 0;

    const current = acc[key];

    if (!current) {
      acc[key] = {
        userId: donator.userId || key, // Always have a valid ID for React keys
        name: normalizedName,
        totalAmount: currentAmount,
        avatarUrl: donator.avatarUrl,
        lastDonatedAt: donator.createdAt || new Date().toISOString(),
      };
      return acc;
    }

    // 3. Accumulate total
    current.totalAmount += currentAmount;

    // 4. Update to latest profile data safely
    const newDate = new Date(donator.createdAt || 0).getTime();
    const oldDate = new Date(current.lastDonatedAt).getTime();
    const isNewer = newDate >= oldDate;

    if (isNewer) {
      current.lastDonatedAt = donator.createdAt;
      
      // Update name only if it's explicitly provided and valid
      if (donator.name && donator.name.trim() !== "") {
         current.name = donator.name.trim();
      }

      // Update avatar ONLY if the new one exists (prevent overriding with null)
      if (donator.avatarUrl && donator.avatarUrl !== "") {
        current.avatarUrl = donator.avatarUrl;
      }
    } else {
      // Even if the record is older, if current avatar is null but this old one has it, keep the old one
      if (!current.avatarUrl && donator.avatarUrl) {
         current.avatarUrl = donator.avatarUrl;
      }
    }

    return acc;
  }, {});

  // 5. Sort descending by totalAmount
  return Object.values(grouped).sort((a, b) => b.totalAmount - a.totalAmount);
}