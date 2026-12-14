// src/lib/emoji-utils.ts

export interface BadgeTier {
  min: number;
  label: string;
  emoji: string | null;
}

export const TIERS: BadgeTier[] = [
  { min: 0, label: "Starter", emoji: null },
  { min: 20, label: "Coffee Booster", emoji: "/coffee.webp" },
  { min: 40, label: "Star Booster", emoji: "/star.webp" },
  { min: 60, label: "Flame Booster", emoji: "/flame.webp" },
  { min: 80, label: "Rocket Booster", emoji: "/rocket.webp" },
  { min: 100, label: "Grey Card", emoji: "/grey-card.webp" },
  { min: 300, label: "Gold Card", emoji: "/gold-card.webp" },
  { min: 500, label: "Rainbow Card", emoji: "/rainbow-card.webp" },
  { min: 1000, label: "Black Card", emoji: "/black-card.webp" },
  { min: 2000, label: "Diamond VIP", emoji: "/diamond.webp" },
];

// รองรับการแปลงค่า Emoji เดิมที่ค้างอยู่ใน Database ให้ชี้ไปยังไฟล์ .webp ใหม่
const LEGACY_EMOJI_TO_BADGE_MAP: Record<string, string> = {
  "☕": "/coffee.webp",
  "⭐": "/star.webp",
  "🔥": "/flame.webp",
  "🚀": "/rocket.webp",
  "💎": "/diamond.webp",
};

export const ALL_EMOJIS = TIERS.map((t) => t.emoji).filter(
  Boolean,
) as string[];

export function resolveBadgeImageSrc(
  badge: string | null | undefined,
): string | null {
  if (!badge) return null;
  const trimmed = badge.trim();
  if (!trimmed) return null;

  if (ALL_EMOJIS.includes(trimmed)) {
    return trimmed;
  }

  const withLeadingSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  if (ALL_EMOJIS.includes(withLeadingSlash)) {
    return withLeadingSlash;
  }

  return LEGACY_EMOJI_TO_BADGE_MAP[trimmed] ?? null;
}

export function getBadgeLabel(badge: string | null | undefined): string {
  const resolved = resolveBadgeImageSrc(badge);
  if (!resolved) return "Badge";
  return TIERS.find((t) => t.emoji === resolved)?.label ?? "Badge";
}

export function getUserTier(totalAmount: number) {
  return [...TIERS].reverse().find((t) => totalAmount >= t.min) || TIERS[0];
}

export function getAvailableEmojis(totalAmount: number) {
  return TIERS.filter((t) => totalAmount >= t.min && t.emoji !== null).map(
    (t) => t.emoji as string,
  );
}

export function getNextTier(totalAmount: number) {
  return TIERS.find((t) => totalAmount < t.min) || null;
}