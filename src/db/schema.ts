// src/db/schema.ts
import { pgTable, text, integer, boolean, timestamp, uuid, decimal } from "drizzle-orm/pg-core";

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
  // 🌟 บังคับ Not Null และเอา onDelete: 'set null' ออก เพราะนี่คือประวัติการทำรายการ
  userId: uuid("user_id").references(() => users.id).notNull(),
  // 🌟 Snapshot ข้อมูลตอน Donate (ใครเปลี่ยนชื่อทีหลัง ป้ายไฟวิ่งเก่าก็ยังโชว์ชื่อเดิม)
  name: text("name").notNull(), 
  // 🌟 แนะนำเพิ่ม avatar_url Snapshot ด้วย จะได้ไม่ต้อง Join เลยแม้แต่นิดเดียว!
  avatarUrl: text("avatar_url"),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  // เชื่อมกับตาราง payments เพื่อให้รู้ว่าสลิปไหนอนุมัติ
  paymentId: uuid("payment_id").references(() => payments.id), 
});