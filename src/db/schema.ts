// src/db/schema.ts
import { pgTable, text, integer, boolean, timestamp, uuid } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  // ใช้ ID แบบ UUID เพื่อให้ตรงกับ auth.users ของ Supabase
  id: uuid("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(), // 🌟 เพิ่มบรรทัดนี้ให้ตรงกับ SQL Trigger
});

export const menus = pgTable("menus", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  nation: text("nation").notNull(), // 'thai', 'japanese', 'chinese', etc.
  category: text("category").notNull(),
  priceMin: integer("price_min").notNull(),
  priceMax: integer("price_max").notNull(),
  isSpicy: boolean("is_spicy").default(false).notNull(),
  isFast: boolean("is_fast").default(false).notNull(),
  isSingleDish: boolean("is_single_dish").default(true).notNull(),
  isBuffet: boolean("is_buffet").default(false).notNull(), // 🍲 CRITICAL BUFFET LOGIC
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const spinLogs = pgTable("spin_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  menuId: uuid("menu_id").references(() => menus.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 🌟 เพิ่มตาราง donators สำหรับระบบสนับสนุนนักพัฒนา
export const donators = pgTable("donators", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  amount: integer("amount").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});