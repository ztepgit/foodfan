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

export interface Restaurant {
  id: string;
  name: string;
  nation: FoodNation;
  priceMin: number;
  priceMax: number;
  isBuffet: boolean;
  rating: number;
  description: string;
  color: string;
}

export interface WheelSegment {
  id: string;
  label: string;
  color: string;
  restaurant: Restaurant;
}

export interface SpinResult {
  restaurant: Restaurant;
  visible: boolean;
}

export interface Donator {
  id: string;
  name: string;
  amount?: number;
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
  restaurantName: string;
  nation: FoodNation;
  timestamp: Date;
}


export interface Menu {
  id: string;
  name: string;
  nation: FoodNation; // ดึง Type FoodNation ที่มีอยู่ด้านบนมาใช้ได้เลย
  category: string;
  priceMin: number;
  priceMax: number;
  isSpicy: boolean;
  isFast: boolean;
  isSingleDish: boolean;
  isBuffet: boolean;
  createdAt?: string | Date; // Supabase มักจะส่งกลับมาเป็น string (ISO)
}