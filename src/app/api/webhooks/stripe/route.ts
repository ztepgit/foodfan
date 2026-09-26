import Stripe from 'stripe';
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { db } from "@/src/db"; // นำเข้า drizzle/supabase ของคุณมาใช้

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: "2026-08-26.dahlia",
});

const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(req: Request) {
  const body = await req.text();
  
  // 🌟 รอให้ headers โหลดเสร็จก่อน แล้วค่อย get ค่า
  const reqHeaders = await headers();
  const signature = reqHeaders.get('stripe-signature') as string;

  let event: Stripe.Event;

  try {
    // ยืนยันว่า API นี้ถูกยิงมาจาก Stripe จริงๆ ไม่ใช่แฮกเกอร์
    event = stripe.webhooks.constructEvent(body, signature, endpointSecret);
  } catch (err: any) {
    console.error(`⚠️ Webhook signature verification failed.`, err.message);
    return NextResponse.json({ error: err.message }, { status: 400 });
  }

  // ดักจับ Event ที่จ่ายเงินสำเร็จ
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    
    const amountPaid = (session.amount_total || 0) / 100; // แปลงสตางค์กลับเป็นบาท
    const donorName = session.metadata?.donorName || "Anonymous";

    console.log(`✅ ชำระเงินสำเร็จ! ผู้บริจาค: ${donorName}, ยอด: ${amountPaid} บาท`);

    // 🌟 TODO: เขียนคำสั่ง Drizzle ORM หรือ Supabase เพื่อ insert ข้อมูลลงตาราง payments และ donators ตรงนี้
    // เช่น: await db.insert(donators).values({ name: donorName, amount: amountPaid });
  }

  return NextResponse.json({ received: true }, { status: 200 });
}