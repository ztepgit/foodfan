// src/store/donation-queue.ts
import { create } from "zustand";
import { immer } from "zustand/middleware/immer";

export interface TopSpender {
  id: string; // The user_id
  userId: string;
  name: string;
  totalAmount: number;
  avatarUrl?: string | null;
  lastDonatedAt: string;
}

export interface Donator {
  id: string;
  userId: string;
  name: string;
  amount: number;
  avatarUrl?: string | null;
  createdAt: string;
  highlight?: boolean; 
}

interface LeaderboardState {
  leaderboard: TopSpender[];
  recentQueue: Donator[]; 
  highlightMap: Record<string, boolean>; // 🌟 ใช้ Plain Object แทน Set
  isLoading: boolean;
  
  // Actions
  setLeaderboard: (data: TopSpender[]) => void;
  setRecentQueue: (items: Donator[]) => void;
  addHighlight: (id: string) => void;
  clearHighlights: () => void;
}

export const useLeaderboardStore = create<LeaderboardState>()(
  immer((set, get) => ({
    leaderboard: [],
    recentQueue: [],
    highlightMap: {}, // 🌟 ค่าเริ่มต้นเป็น Object เปล่า
    isLoading: true,

    setLeaderboard: (data) =>
      set((state) => {
        state.leaderboard = data;
        state.isLoading = false;
      }),

    setRecentQueue: (items) => {
      const currentHighlightMap = get().highlightMap;
      set((state) => {
        // จำกัดคิวให้ไม่เกิน 30 เพื่อไม่ให้เมมโมรี่บวม
        state.recentQueue = items.slice(0, 30).map((d) => ({
          ...d,
          highlight: !!currentHighlightMap[d.id], // 🌟 ตรวจสอบแบบ Key Lookup
        }));
      });
    },

    addHighlight: (id) =>
      set((state) => {
        state.highlightMap[id] = true; // 🌟 กำหนดค่า Key ทันที
        // อัปเดตสถานะในคิวปัจจุบันทันที
        const item = state.recentQueue.find(d => d.id === id);
        if (item) item.highlight = true;
      }),

    clearHighlights: () =>
      set((state) => {
        state.highlightMap = {}; // 🌟 เคลียร์ค่าด้วย Object เปล่า
        state.recentQueue.forEach((d) => {
          d.highlight = false;
        });
      }),
  }))
);