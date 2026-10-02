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

// 🌟 เปลี่ยนเป็นคำภาษาอังกฤษ เพื่อใช้เป็นทั้ง Default Data และ i18n Key
const DEFAULT_CUSTOM_ITEMS = [
  "Crispy Pork Basil", 
  "Shabu", 
  "Papaya Salad", 
  "Pizza", 
  "Fried Rice"
];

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