// src/lib/emoji-utils.ts

export const TIERS = [
    { min: 0, label: "Starter", emoji: null },
    { min: 20, label: "Booster", emoji: "☕" },
    { min: 50, label: "Star Booster", emoji: "⭐" },
    { min: 100, label: "Hype Booster", emoji: "🔥" },
    { min: 500, label: "Rocket Booster", emoji: "🚀" },
    { min: 1000, label: "Elite Booster", emoji: "💎" },
];

export function getUserTier(totalAmount: number) {
    return [...TIERS].reverse().find((t) => totalAmount >= t.min) || TIERS[0];
}

export function getAvailableEmojis(totalAmount: number) {
    return TIERS
        .filter((t) => totalAmount >= t.min && t.emoji !== null)
        .map((t) => t.emoji as string);
}

export function getNextTier(totalAmount: number) {
    return TIERS.find((t) => totalAmount < t.min) || null;
}

// สร้างลิสต์ของ Emoji ทั้งหมดเพื่อนำไปใช้ใน Zod Schema
export const ALL_EMOJIS = TIERS
    .map(t => t.emoji)
    .filter(Boolean) as string[];