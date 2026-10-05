// src/store/useMenuStore.ts
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { Menu, FilterState } from '@/src/types';

interface MenuStore {
  menus: Menu[];
  filters: FilterState;
  resultMenu: Menu | null;
  lastResults: string[]; // เก็บ ID ของ 3 เมนูล่าสุด
  setMenus: (menus: Menu[]) => void;
  setFilters: (filters: Partial<FilterState>) => void;
  spin: () => void;
  setResult: (menu: Menu | null) => void;
  addMenu: (menu: Menu) => void;
}

// 🌟 แยกตัวแปร Default Filters ออกมา อัปเดตให้ตรงกับ Type ใหม่ล่าสุด
const defaultFilters: FilterState = {
  nation: 'all',
  priceRange: { min: 40, max: 1000 }, // 🌟 ค่า Default 40-1000
  spicy: 'all',
  speed: 'all',
  type: 'all',
  buffet: 'all',
  snack: 'all',
  dessert: 'all',
  clean: 'all',
  vegetarian: 'all',
  vegan: 'all',
  veganJ: 'all',
  noodle: 'all',
};

// ใช้ currying function create<MenuStore>()(immer(...)) เพื่อให้ TypeScript อ่าน Type ได้ถูกต้อง
export const useMenuStore = create<MenuStore>()(
  immer((set, get) => ({
    menus: [],
    filters: defaultFilters,
    resultMenu: null,
    lastResults: [],

    // Immer อนุญาตให้เรากำหนดค่า (mutate) ใส่ state ได้โดยตรง
    setMenus: (menus) => set((state) => {
      state.menus = menus;
    }),

    addMenu: (menu) => set((state) => {
      // เช็คก่อนว่ามีเมนูนี้ใน store หรือยัง (ป้องกัน Realtime เด้งซ้ำกับ Polling)
      const isExist = state.menus.some(m => m.id === menu.id);
      if (!isExist) {
        state.menus.push(menu); // Immer ทำให้เรา push ตรงๆ ได้เลย!
      }
    }),

    setFilters: (newFilters) => set((state) => {
      // ใช้ Object.assign เพื่ออัปเดตเฉพาะฟิลเตอร์ที่ส่งเข้ามาทับของเดิม
      Object.assign(state.filters, newFilters);
      state.resultMenu = null; // เคลียร์ผลลัพธ์เก่าทิ้งเมื่อผู้ใช้เปลี่ยน Filter
    }),

    setResult: (menu) => set((state) => {
      state.resultMenu = menu;
    }),

    spin: () => {
      const { menus, filters, lastResults } = get();

      // 1. Apply Strict Filters
      let pool = menus.filter((m) => {
        if (filters.nation !== 'all' && m.nation !== filters.nation) return false;
        if (filters.buffet === 'buffet' && !m.isBuffet) return false;
        if (filters.buffet === 'non-buffet' && m.isBuffet) return false;
        if (filters.spicy === 'spicy' && !m.isSpicy) return false;
        if (filters.spicy === 'not_spicy' && m.isSpicy) return false;
        if (filters.speed === 'fast' && !m.isFast) return false;
        if (filters.speed === 'slow' && m.isFast) return false;
        if (filters.type === 'single_dish' && !m.isSingleDish) return false;
        if (filters.type === 'shared' && m.isSingleDish) return false;

        // 🌟 กรองของว่าง (Snack)
        if (filters.snack === 'snack' && m.category !== 'ของว่าง') return false;
        if (filters.snack === 'main' && m.category === 'ของว่าง') return false;

        // 🌟 กรองของหวาน (Dessert)
        if (filters.dessert === 'dessert' && m.category !== 'ของหวาน') return false;
        if (filters.dessert === 'savory' && m.category === 'ของหวาน') return false;

        // 🥗 1. กรองอาหารคลีน
        if (filters.clean === 'clean' && !m.isClean) return false;
        if (filters.clean === 'not_clean' && m.isClean) return false;

        // 🥕 2. กรองอาหารมังสวิรัติ
        if (filters.vegetarian === 'vegetarian' && !m.isVegetarian) return false;
        if (filters.vegetarian === 'not_vegetarian' && m.isVegetarian) return false;

        // 🌱 3. กรองวีแกน
        if (filters.vegan === 'vegan' && !m.isVegan) return false;
        if (filters.vegan === 'not_vegan' && m.isVegan) return false;

        // 🧘 4. กรองอาหารเจ
        if (filters.veganJ === 'vegan_j' && !m.isVeganJ) return false;
        if (filters.veganJ === 'not_vegan_j' && m.isVeganJ) return false;

        // 🍜 5. กรองก๋วยเตี๋ยว / เมนูเส้น (เพิ่ม Logic ตรงนี้)
        const isNoodleMenu = m.name.includes("เส้น") || m.name.includes("ก๋วยเตี๋ยว") || m.category === 'noodle';
        if (filters.noodle === 'noodle' && !isNoodleMenu) return false;
        if (filters.noodle === 'not_noodle' && isNoodleMenu) return false;

        // กรองราคา (ดักจับกรณีที่ข้อมูล price_min/max จากฐานข้อมูลเป็น null/undefined)
        const priceMin = m.priceMin ?? 0;
        const priceMax = m.priceMax ?? 0;
        if (priceMax < filters.priceRange.min || priceMin > filters.priceRange.max) return false;

        return true;
      });

      // 2. Avoid Last 3 Results (Anti-Fatigue Logic)
      // กรองเมนูที่เพิ่งได้ออกไป แต่ถ้ากรองแล้วไม่เหลืออะไรเลย ก็ต้องยอมให้สุ่มซ้ำได้ ไม่งั้นจะขึ้น Error
      const poolWithoutHistory = pool.filter(m => !lastResults.includes(m.id));
      if (poolWithoutHistory.length > 0) {
        pool = poolWithoutHistory;
      }

      // ถ้าหลังจากกรองทุกอย่างแล้วไม่เจอเมนูเลย ให้เคลียร์ค่า result เป็น null
      if (pool.length === 0) {
        set((state) => { state.resultMenu = null; });
        return;
      }

      // 3. Weighted Random Logic
      const currentHour = new Date().getHours();
      const isLunchTime = currentHour >= 11 && currentHour <= 13;

      let weightedPool: Menu[] = [];
      pool.forEach(menu => {
        let weight = 1; // Base weight

        // Lunch time -> Boost fast meals (x3 chance)
        if (isLunchTime && menu.isFast) weight += 2;

        // เพิ่มลง Pool ตามน้ำหนัก
        for (let i = 0; i < weight; i++) {
          weightedPool.push(menu);
        }
      });

      // Random pick
      const randomIndex = Math.floor(Math.random() * weightedPool.length);
      const selected = weightedPool[randomIndex];

      // Update state
      set((state) => {
        state.resultMenu = selected;

        // Immer ทำให้เราใช้ Array Methods ได้เลย
        state.lastResults.unshift(selected.id);
        if (state.lastResults.length > 3) {
          state.lastResults.pop();
        }
      });
    }
  }))
);