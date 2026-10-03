// src/types.ts

// 1. นานาชาติ (Nations)
export type FoodNation =
  | 'all'
  | 'thai'
  | 'japanese'
  | 'chinese'
  | 'italian'
  | 'korean'
  | 'indian'
  | 'mexican'
  | 'american'
  | 'french'
  | 'vietnamese';

// 2. ตัวเลือกเฉพาะทาง (Union Types สำหรับ Filter)
export type BuffetType = 'all' | 'buffet' | 'non-buffet';
export type SpicyType = 'all' | 'spicy' | 'not_spicy';
export type SpeedType = 'all' | 'fast' | 'slow';
export type DishType = 'all' | 'single_dish' | 'shared';
export type SnackType = 'all' | 'main' | 'snack';
export type DessertType = 'all' | 'savory' | 'dessert';
export type CleanType = 'all' | 'clean' | 'not_clean';
export type VegetarianType = 'all' | 'vegetarian' | 'not_vegetarian';
export type VeganType = 'all' | 'vegan' | 'not_vegan';
export type VeganJType = 'all' | 'vegan_j' | 'not_vegan_j';
export type NoodleType = 'all' | 'noodle' | 'not_noodle';

// 3. ช่วงราคา
export interface PriceRange {
  min: number;
  max: number;
}

// 4. สถานะของตัวกรอง (Filter State)
export interface FilterState {
  nation: FoodNation;
  priceRange: PriceRange;
  buffet: BuffetType;
  spicy: SpicyType;
  speed: SpeedType;
  type: DishType;
  snack: SnackType;
  dessert: DessertType;
  clean: CleanType;
  vegetarian: VegetarianType;
  vegan: VeganType;
  veganJ: VeganJType;
  noodle: NoodleType;

}

// 5. โครงสร้างเมนูอาหาร (ยึดตาม Database Schema)
export interface Menu {
  id: string;
  name: string;
  engKaraokeMenuName?: string | null;
  engMenuName?: string | null;
  nation: FoodNation;
  category: string | null; // เก็บ 'ของว่าง', 'ของหวาน', 'เส้น', 'ต้ม' ฯลฯ
  priceMin: number;
  priceMax: number;
  isSpicy: boolean;
  isFast: boolean;
  isSingleDish: boolean;
  isBuffet: boolean;
  createdAt?: string | Date;
  isClean: boolean;
  isVegetarian: boolean;
  isVegan: boolean;
  isVeganJ: boolean;
}

// 6. ข้อมูลผู้สนับสนุน (Donation System)
export interface Donator {
  id: string;
  userId: string;
  name: string;
  amount: number;      // จำนวนเงินในบิลนั้นๆ
  totalAmount?: number; // ยอดรวม (สำหรับหน้า Hall of Fame)
  createdAt: string;
  isSelf?: boolean;
  avatarUrl?: string | null;
}

// 7. สถิติเว็บไซต์ (Live Stats)
export interface SiteStats {
  totalVisits: number;
  totalSpins: number;
  activeUsers: number;
  todaySpins: number;
}

// 8. ประวัติการสุ่ม (Spin History)
export interface SpinHistoryItem {
  id: string;
  userName?: string;
  avatarUrl?: string | null;
  menuName: string;
  nation: FoodNation;
  timestamp: string | Date;
}