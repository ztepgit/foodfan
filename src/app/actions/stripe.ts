// src/app/actions/stripe.ts
"use server";

import Stripe from "stripe";
import { redirect } from "next/navigation";

// สร้าง Stripe Instance
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: "2026-08-26.dahlia",
});

export async function createCheckoutSession(amount: number, donorName: string, userId: string) {
  // ดึงค่าจาก .env ถ้าไม่มีให้ใช้ http://localhost:3000 เป็นค่าเริ่มต้น
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

  // สร้าง Session การจ่ายเงิน
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ["promptpay", "card"], // รองรับพร้อมเพย์และบัตรเครดิต
    line_items: [
      {
        price_data: {
          currency: "thb",
          product_data: {
            name: "โดเนทให้ Foodfan",
            description: `ผู้สนับสนุน: ${donorName}`,
          },
          unit_amount: amount * 100, // Stripe ของไทยใช้หน่วยเป็น "สตางค์" (เช่น 50 บาท = 5000)
        },
        quantity: 1,
      },
    ],
    mode: "payment",
    // ใส่ metadata เพื่อให้ตอน Webhook ยิงกลับมา เราจะรู้ว่าใครเป็นคนจ่าย
    metadata: {
      donorName: donorName,
      userId: userId,
    },
    // 🌟 แก้ไขบรรทัด success_url ให้เป็นแบบนี้เพื่อส่งยอดเงินกลับมาด้วย:
    success_url: `${baseUrl}/donate?payment=success&amount=${amount}`, 
    cancel_url: `${baseUrl}/donate`,
  });

  // เด้งผู้ใช้ไปยังหน้าจ่ายเงินของ Stripe
  redirect(session.url!);
}