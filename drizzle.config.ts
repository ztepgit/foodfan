// drizzle.config.ts
import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

// โหลดค่าจากไฟล์ .env.local
dotenv.config({ path: '.env.local' });

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    // 🌟 เปลี่ยนจาก DATABASE_URL เป็น DIRECT_URL
    url: process.env.DIRECT_URL!,
  },
});