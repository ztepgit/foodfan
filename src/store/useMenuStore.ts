import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { Menu } from '@/src/types';

interface FilterState {
    nation: string;
    category: string;
    priceRange: { min: number; max: number };
    spicy: 'all' | 'spicy' | 'not_spicy';
    speed: 'all' | 'fast' | 'slow';
    budget: number | 'custom';
    type: 'all' | 'single_dish' | 'shared';
    buffet: 'all' | 'buffet' | 'non-buffet';
}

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

// ใช้ currying function create<MenuStore>()(immer(...)) เพื่อให้ TypeScript อ่าน Type ได้ถูกต้อง
export const useMenuStore = create<MenuStore>()(
    immer((set, get) => ({
        menus: [],
        filters: {
            nation: 'all', category: 'all', priceRange: { min: 0, max: 1500 },
            spicy: 'all', speed: 'all', budget: 'custom', type: 'all', buffet: 'all'
        },
        resultMenu: null,
        lastResults: [],

        // Immer อนุญาตให้เรากำหนดค่า (mutate) ใส่ state ได้โดยตรง
        setMenus: (menus) => set((state) => {
            state.menus = menus;
        }),

        // ในการสร้าง Store ให้เพิ่มฟังก์ชันนี้เข้าไป:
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
                if (m.priceMax < filters.priceRange.min || m.priceMin > filters.priceRange.max) return false;
                return true;
            });

            // 2. Avoid Last 3 Results (Anti-Fatigue Logic)
            pool = pool.filter(m => !lastResults.includes(m.id));

            if (pool.length === 0) {
                set((state) => { state.resultMenu = null; });
                // ฝั่ง UI (หน้า page.tsx) ค่อยเอาไปเช็คต่อว่า ถ้ากดสุ่มแล้วผลลัพธ์เป็น null ให้แสดง Toast แจ้งเตือนว่า "ไม่พบเมนูที่ตรงกับเงื่อนไข"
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

                // Immer ทำให้เราใช้ Array Methods (unshift, pop) ได้เลย ไม่ต้อง clone array ใหม่
                state.lastResults.unshift(selected.id);
                if (state.lastResults.length > 3) {
                    state.lastResults.pop();
                }
            });
        }
    }))
);