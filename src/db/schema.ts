// src/db/schema.ts
import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  uuid,
  decimal,
  index,
  pgEnum,
  uniqueIndex,
  varchar,
  check,
  unique,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// --- 1. ตาราง Users ---
export const users = pgTable("users", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  avatarUrl: text("avatar_url"),
  isProfileCustomized: boolean("is_profile_customized")
    .default(false)
    .notNull(), // สำหรับกัน OAuth ทับ
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  emoji: text("emoji"), // Nullable - ป้ายประจำตัวปัจจุบัน
});

export type SelectUser = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const customSpinEvents = pgTable("custom_spin_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type SelectCustomSpinEvent = typeof customSpinEvents.$inferSelect;
export type InsertCustomSpinEvent = typeof customSpinEvents.$inferInsert;

export const menus = pgTable(
  "menus",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    engKaraokeMenuName: text("eng_karaoke_menu_name"),
    engMenuName: text("eng_menu_name"),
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
  },
  (table) => [unique("menus_name_nation_unique").on(table.name, table.nation)],
);

export const spinLogs = pgTable("spin_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id),
  menuId: uuid("menu_id")
    .references(() => menus.id)
    .notNull(),

  userName: text("user_name").notNull().default("ผู้สุ่มลึกลับ"),
  avatarUrl: text("avatar_url"),
  emoji: text("emoji"),
  menuName: text("menu_name").notNull().default("Secret Menu"),
  nation: text("nation").notNull().default("all"),

  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// 🌟 Define Enum สำหรับ Payment Status
export const paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "verified",
  "rejected",
]);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id)
      .notNull(),
    amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
    slipUrl: text("slip_url"),
    status: paymentStatusEnum("status").default("pending").notNull(), // ใช้ Enum แทน text
    source: text("source").default("web").notNull(),
    bankRef: varchar("bank_ref", { length: 255 }), // มาจาก Slip OK
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
  },
  (table) => [
    // 🌟 ป้องกันการใช้สลิปซ้ำเด็ดขาดระดับ Database
    uniqueIndex("payments_bank_ref_idx").on(table.bankRef),
  ],
);

export const donators = pgTable(
  "donators",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),

    name: text("name").notNull(),
    avatarUrl: text("avatar_url"),
    emoji: text("emoji"),
    amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    paymentId: uuid("payment_id").references(() => payments.id),
  },
  (table) => [index("idx_donators_created_at").on(table.createdAt)],
);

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
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),

  lastSeen: timestamp("last_seen", { withTimezone: true }).notNull(),
});

// --- Public Profiles & Foodfan ID ---
export const userProfiles = pgTable(
  "user_profiles",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    foodfanId: text("foodfan_id"),
    foodfanIdChangedAt: timestamp("foodfan_id_changed_at", {
      withTimezone: true,
    }),
    bio: text("bio"),
    facebookUrl: text("facebook_url"),
    instagramUrl: text("instagram_url"),
    tiktokUrl: text("tiktok_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("user_profiles_foodfan_id_lower_unique_idx")
      .on(sql`lower(${table.foodfanId})`)
      .where(sql`${table.foodfanId} IS NOT NULL`),
    index("user_profiles_foodfan_id_lower_pattern_idx")
      .on(sql`lower(${table.foodfanId}) text_pattern_ops`)
      .where(sql`${table.foodfanId} IS NOT NULL`),
  ],
);

export type SelectUserProfile = typeof userProfiles.$inferSelect;
export type InsertUserProfile = typeof userProfiles.$inferInsert;

export const userProfilePhotos = pgTable(
  "user_profile_photos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    imageUrl: text("image_url").notNull(),
    sortOrder: integer("sort_order").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("user_profile_photos_user_sort_unique").on(
      table.userId,
      table.sortOrder,
    ),
    check(
      "user_profile_photos_sort_order_check",
      sql`${table.sortOrder} >= 0 AND ${table.sortOrder} <= 3`,
    ),
  ],
);

export type SelectUserProfilePhoto = typeof userProfilePhotos.$inferSelect;
export type InsertUserProfilePhoto = typeof userProfilePhotos.$inferInsert;
