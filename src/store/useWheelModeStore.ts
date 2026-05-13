// src/store/useWheelModeStore.ts
import { create } from "zustand";

export type WheelMode = "random" | "custom";

interface WheelModeState {
  mode: WheelMode;
  customItems: string[];
  draftInput: string;
  setMode: (mode: WheelMode) => void;
  setCustomItems: (items: string[]) => void;
  setDraftInput: (value: string) => void;
  addCustomItem: (item: string) => void;
  removeCustomItem: (index: number) => void;
  reset: () => void;
}

const DEFAULT_CUSTOM_ITEMS = ["กะเพราหมูกรอบ", "ชาบู", "ส้มตำ", "พิซซ่า", "ข้าวผัด"];

export const useWheelModeStore = create<WheelModeState>((set) => ({
  mode: "random",
  customItems: DEFAULT_CUSTOM_ITEMS,
  draftInput: "",
  setMode: (mode) => set({ mode }),
  setCustomItems: (items) => set({ customItems: items }),
  setDraftInput: (value) => set({ draftInput: value }),
  addCustomItem: (item) =>
    set((state) => ({
      customItems: [...state.customItems, item],
      draftInput: "",
    })),
  removeCustomItem: (index) =>
    set((state) => ({
      customItems: state.customItems.filter((_, i) => i !== index),
    })),
  reset: () =>
    set({
      mode: "random",
      customItems: DEFAULT_CUSTOM_ITEMS,
      draftInput: "",
    }),
}));