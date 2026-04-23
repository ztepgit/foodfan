export type FoodNation =
  | "all"
  | "thai"
  | "japanese"
  | "chinese"
  | "italian"
  | "korean"
  | "indian"
  | "mexican"
  | "american"
  | "french"
  | "vietnamese";

export type BuffetOption = "all" | "buffet" | "non-buffet";

export interface PriceRange {
  min: number;
  max: number;
}

export interface FilterState {
  nation: FoodNation;
  category: string;
  priceRange: { min: number; max: number };
  spicy: 'all' | 'spicy' | 'not_spicy';
  speed: 'all' | 'fast' | 'slow';
  budget: number | 'custom';
  type: 'all' | 'single_dish' | 'shared';
  buffet: 'all' | 'buffet' | 'non-buffet';
}

export interface Menu {
  id: string;
  name: string;
  nation: FoodNation;
  category: string | null;
  priceMin: number;
  priceMax: number;
  isSpicy: boolean;
  isFast: boolean;
  isSingleDish: boolean;
  isBuffet: boolean;
  createdAt?: string | Date;
}

export interface Donator {
  id: string;
  userId: string;
  name: string;
  amount?: number;
  createdAt: string;
  isSelf?: boolean;
  avatarUrl?: string | null;
}

export interface SiteStats {
  totalVisits: number;
  totalSpins: number;
  activeUsers: number;
  todaySpins: number;
}

export interface SpinHistoryItem {
  id: string;
  userName: string;
  menuName: string; // 👈 เปลี่ยนจาก restaurantName เป็น menuName
  nation: FoodNation;
  timestamp: Date;
}