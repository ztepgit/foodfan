import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
import 'dotenv/config'; // 🌟 เพิ่มบรรทัดนี้สำคัญมาก เพื่อโหลด .env ตอนรัน Script 

const connectionString = process.env.DATABASE_URL;

// เช็คว่าหา URL เจอไหม
if (!connectionString) {
  throw new Error("❌ DATABASE_URL is missing in .env file");
}

const client = postgres(connectionString, { prepare: false });
export const db = drizzle(client, { schema });