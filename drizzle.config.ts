import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

// โหลดค่าจากไฟล์ .env.local
dotenv.config({ path: '.env.local' });

export default defineConfig({
  schema: './src/db/schema.ts', // ตำแหน่งไฟล์ schema ที่เราสร้างไว้ตอนแรก
  out: './drizzle', // โฟลเดอร์สำหรับเก็บประวัติ migration (เผื่อใช้ในอนาคต)
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});