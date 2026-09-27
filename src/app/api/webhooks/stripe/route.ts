// src/app/api/webhooks/stripe/route.ts
import Stripe from 'stripe';
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { db } from "@/src/db";
import { payments, donators, users } from "@/src/db/schema";
import { eq } from "drizzle-orm";
// 🌟 นำเข้า revalidatePath
import { revalidatePath } from 'next/cache'; 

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
    const userId = session.metadata?.userId; // 🌟 ดึง userId ที่เราจะแนบมาจาก metadata

    if (!userId) {
      console.error("❌ ขาด userId ใน metadata");
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }

    console.log(`✅ ชำระเงินสำเร็จ! ผู้บริจาค: ${donorName}, ยอด: ${amountPaid} บาท`);

    try {
      // 1. ค้นหาข้อมูล User เพื่อเอา Avatar และ Emoji ไปใส่ใน Marquee
      const [userRecord] = await db.select().from(users).where(eq(users.id, userId));

      await db.transaction(async (tx) => {
        // 2. บันทึกลงตาราง payments
        const [newPayment] = await tx.insert(payments).values({
          userId: userId,
          amount: amountPaid.toString(), // Drizzle decimal ใช้ string ได้
          status: "verified",
          source: "stripe",
          bankRef: session.id, // ใช้ session id ของ stripe อ้างอิงกันข้อมูลซ้ำ
          verifiedAt: new Date(),
        }).returning({ id: payments.id });

        // 3. บันทึกลงตาราง donators เพื่อไปโชว์ที่ Marquee & Hall of Fame
        await tx.insert(donators).values({
          userId: userId,
          name: donorName,
          amount: amountPaid.toString(),
          avatarUrl: userRecord?.avatarUrl || null,
          emoji: userRecord?.emoji || null,
          paymentId: newPayment.id,
        });
      });
      console.log("💾 บันทึกข้อมูลลงฐานข้อมูลสำเร็จ!");

      // 🌟 4. สั่งล้างแคชหน้าแรก เพื่อให้ Hall of Fame ดึงข้อมูลใหม่ทันที
      revalidatePath("/");
      
    } catch (dbError) {
      console.error("❌ บันทึกฐานข้อมูลล้มเหลว:", dbError);
      return NextResponse.json({ error: "Database Error" }, { status: 500 });
    }
  }

  return NextResponse.json({ received: true }, { status: 200 });
}