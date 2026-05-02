// src/db/schema.ts
import { pgTable, text, integer, boolean, timestamp, uuid, decimal, index } from "drizzle-orm/pg-core";
import { sql } from 'drizzle-orm';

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
  isClean: boolean("is_clean").default(false).notNull(),
  isVegetarian: boolean("is_vegetarian").default(false).notNull(),
  isVegan: boolean("is_vegan").default(false).notNull(),
  isVeganJ: boolean("is_vegan_j").default(false).notNull(),
});

// 🔥 อัปเกรดเป็น SNAPSHOT PATTERN
export const spinLogs = pgTable("spin_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id), // เชื่อมกับ User (สามารถ null ได้ถ้าเป็น Anonymous)
  menuId: uuid("menu_id").references(() => menus.id).notNull(),

  // 🔥 SNAPSHOT FIELDS (Denormalized for O(1) Reads)
  // เก็บข้อมูล ณ วินาทีที่สุ่ม เพื่อให้ประวัติไม่เพี้ยนแม้อนาคตจะเปลี่ยนชื่อหรือรูป
  userName: text("user_name").notNull().default("ผู้สุ่มลึกลับ"),
  avatarUrl: text("avatar_url"),
  menuName: text("menu_name").notNull().default("Secret Menu"),
  nation: text("nation").notNull().default("all"),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  // 🌟 บิลเงินต้องห้าม set null มั่วซั่ว ถ้าลบ User บิลควรเก็บไว้เป็นหลักฐาน หรือให้มันลบตามไป (Cascade)
  // แต่ในระบบการเงิน มักจะไม่ลบ User ตรงๆ แต่อาจจะแค่ Deactivate ครับ ดังนั้นเราดึง onDelete: 'set null' ออกดีกว่า
  userId: uuid("user_id").references(() => users.id).notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  slipUrl: text("slip_url"),
  // สถานะ: pending, verified, rejected
  status: text("status").default("pending").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  verifiedAt: timestamp("verified_at"),
  // เผื่อเก็บ Reference ID จากธนาคารในอนาคต
  bankRef: text("bank_ref"),
});

// 🌟 ตาราง donators แบบ Snapshot Pattern (Optimized Read Model)
export const donators = pgTable("donators", {
  id: uuid("id").primaryKey().defaultRandom(),

  // 🔥 HYBRID APPROACH: ยอมให้เป็น Null ได้ สำหรับ Fake Seed แต่ยังเก็บความสัมพันธ์ไว้สำหรับ User จริง
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),

  name: text("name").notNull(),
  avatarUrl: text("avatar_url"),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  paymentId: uuid("payment_id").references(() => payments.id),
}, (table) => [
  index("idx_donators_created_at").on(table.createdAt)
]);

export const appConfig = pgTable("app_config", {
  key: text("key").primaryKey(),
  value: text("value").notNull(), // เก็บเป็น JSON string: {"id":"เบอร์","name":"ชื่อ"}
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
  // ใช้ text ("user_id") เพื่อให้สอดคล้องกับ Type ของ id ในตาราง users ที่คุณมีอยู่
  userId: text("user_id").primaryKey(),
  lastSeen: timestamp("last_seen", { withTimezone: true }).notNull(),
});