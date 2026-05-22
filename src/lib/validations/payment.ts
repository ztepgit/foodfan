// src/lib/validations/payment.ts
import { z } from "zod";

// --- Frontend & Server Action Input ---
export const verifyDonationSchema = z.object({
    // 🌟 1. ใช้ coerce เผื่อ Frontend เผลอส่ง amount เป็น String ("50" -> 50)
    // 🌟 2. ใส่ .max() เพื่อป้องกัน Numeric Overflow ในฐานข้อมูล (เช่น มีคนจงใจส่งยอด 999,999,999,999)
    amount: z.coerce
        .number({ invalid_type_error: "รูปแบบจำนวนเงินไม่ถูกต้อง" })
        .positive("จำนวนเงินต้องมากกว่า 0")
        .max(1000000, "จำนวนเงินเกินขีดจำกัดที่ระบบรองรับ"),

    // 🌟 3. 강제 URL ให้รับเฉพาะ http/https เท่านั้น ป้องกันการโจมตีแบบ XSS ด้วย pseudo-protocols
    slipUrl: z.string()
        .url("รูปแบบ URL ของสลิปไม่ถูกต้อง")
        .refine((url) => url.startsWith("https://") || url.startsWith("http://"), {
            message: "URL ต้องขึ้นต้นด้วย http หรือ https เท่านั้น",
        }),
});

export type VerifyDonationInput = z.infer<typeof verifyDonationSchema>;

// --- Slip OK API Response Schema ---
// ไม่เชื่อใจ 3rd party API เด็ดขาด ต้อง Validate เสมอ
export const slipOkResponseSchema = z.object({
    success: z.boolean(),
    data: z.object({
        transRef: z.string().min(1, "ไม่พบ Transaction Reference"),
        amount: z.number().positive(),
        sender: z.object({
            // 🌟 ใช้ .trim() เพื่อตัดช่องว่างที่ API อาจจะแถมมาให้
            name: z.string().trim().optional(),
        }).optional(),
    }).optional(),
    message: z.string().optional(),
});

export type SlipOkResponse = z.infer<typeof slipOkResponseSchema>;