// src/db/schema.ts
import { pgTable, text, integer, boolean, timestamp, uuid, decimal, index } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(), 
  emoji: text("emoji"), // Nullable - ป้ายประจำตัวปัจจุบัน
});

export const menus = pgTable("menus", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  nation: text("nation").notNull(), 
  category: text("category").notNull(),
  priceMin: integer("price_min").notNull(),
  priceMax: integer("price_max").notNull(),
  isSpicy: boolean("is_spicy").default(false).notNull(),
  isFast: boolean("is_fast").default(false).notNull(),
  isSingleDish: boolean("is_single_dish").default(true).notNull(),
  isBuffet: boolean("is_buffet").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  isClean: boolean("is_clean").default(false).notNull(),
  isVegetarian: boolean("is_vegetarian").default(false).notNull(),
  isVegan: boolean("is_vegan").default(false).notNull(),
  isVeganJ: boolean("is_vegan_j").default(false).notNull(),
});

// 🔥 อัปเกรดเป็น SNAPSHOT PATTERN (สมบูรณ์แบบ)
export const spinLogs = pgTable("spin_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id), 
  menuId: uuid("menu_id").references(() => menus.id).notNull(),

  // 🔥 SNAPSHOT FIELDS 
  userName: text("user_name").notNull().default("ผู้สุ่มลึกลับ"),
  avatarUrl: text("avatar_url"),
  emoji: text("emoji"), // 🌟 [เพิ่มใหม่] เพื่อให้หน้า Feed แสดงผล Emoji ถูกต้อง
  menuName: text("menu_name").notNull().default("Secret Menu"),
  nation: text("nation").notNull().default("all"),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id).notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  slipUrl: text("slip_url"),
  status: text("status").default("pending").notNull(),
  source: text("source").default("web").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  verifiedAt: timestamp("verified_at"),
  bankRef: text("bank_ref"),
});

// 🌟 ตาราง donators แบบ Snapshot Pattern
export const donators = pgTable("donators", {
  id: uuid("id").primaryKey().defaultRandom(),
  
  // 🔥 HYBRID APPROACH
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),

  name: text("name").notNull(),
  avatarUrl: text("avatar_url"),
  emoji: text("emoji"), // Snapshot ของ Emoji ณ ตอนบริจาคสำเร็จ
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  paymentId: uuid("payment_id").references(() => payments.id),
}, (table) => [
  index("idx_donators_created_at").on(table.createdAt)
]);

export const appConfig = pgTable("app_config", {
  key: text("key").primaryKey(),
  value: text("value").notNull(), 
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const stats = pgTable("stats", {
  id: text("id").primaryKey().default("global"),
  totalVisits: integer("total_visits").default(0).notNull(),
  totalSpins: integer("total_spins").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const onlineUsers = pgTable("online_users", {
  // 🌟 ใช้ userId เป็น Primary Key ไปเลย และเป็น uuid ให้ตรงกับ users.id
  // ใส่ onDelete: "cascade" ไว้ด้วย ถ้าลบ User ทิ้ง สถานะออนไลน์ก็จะโดนลบตามอัตโนมัติ
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }), 
    
  lastSeen: timestamp("last_seen", { withTimezone: true }).notNull(),
});