// src/db/index.ts
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
import 'dotenv/config'; 

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("❌ DATABASE_URL is missing in .env file");
}

// 🌟 Export client ออกไปเพื่อให้ Seed script สามารถสั่ง .end() ได้
export const client = postgres(connectionString, { prepare: false });
export const db = drizzle(client, { schema });