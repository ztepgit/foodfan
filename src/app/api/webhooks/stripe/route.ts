// src/app/api/webhooks/stripe/route.ts
import Stripe from 'stripe';
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { db } from "@/src/db";
import { payments, donators, users } from "@/src/db/schema";
import { eq } from "drizzle-orm";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: "2026-08-26.dahlia",
});

const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(req: Request) {
  try {
    const body = await req.text();
    const reqHeaders = await headers();
    const signature = reqHeaders.get('stripe-signature');

    if (!signature) {
      console.error("❌ ไม่มี stripe-signature");
      return NextResponse.json({ error: "Missing stripe-signature" }, { status: 400 });
    }

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(body, signature, endpointSecret);
    } catch (err: any) {
      console.error(`⚠️ Webhook signature verification failed:`, err.message);
      return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      
      const amountPaid = (session.amount_total || 0) / 100;
      const donorName = session.metadata?.donorName || "Anonymous";
      const userId = session.metadata?.userId;

      if (!userId) {
        console.error("❌ ขาด userId ใน metadata");
        return NextResponse.json({ error: "Missing userId in metadata" }, { status: 400 });
      }

      console.log(`✅ รับยอดจาก Stripe! ผู้บริจาค: ${donorName}, ยอด: ${amountPaid} บาท, UserID: ${userId}`);

      try {
        const [userRecord] = await db.select().from(users).where(eq(users.id, userId));

        // 🌟 เปลี่ยนการใช้ db.transaction มาเป็นคำสั่งทีละอันเพื่อความชัวร์ หรือหาจุดที่ Error
        const [newPayment] = await db.insert(payments).values({
            userId: userId,
            amount: amountPaid.toString(), 
            status: "verified",
            source: "stripe",
            bankRef: session.id, 
            verifiedAt: new Date(),
        }).returning({ id: payments.id });

        await db.insert(donators).values({
            userId: userId,
            name: donorName,
            amount: amountPaid.toString(),
            avatarUrl: userRecord?.avatarUrl || null,
            emoji: userRecord?.emoji || null,
            paymentId: newPayment.id,
        });
        
        console.log("💾 บันทึกข้อมูลลงฐานข้อมูลสำเร็จ!");
        
        // 🌟 ตัด revalidatePath("/") ออก เพื่อป้องกัน Error 406 กับ Webhook

      } catch (dbError: any) {
        console.error("❌ บันทึกฐานข้อมูลล้มเหลว (DB Error):", dbError.message || dbError);
        return NextResponse.json({ error: "Database Error", details: dbError.message }, { status: 500 });
      }
    }

    return NextResponse.json({ received: true }, { status: 200 });

  } catch (error: any) {
    console.error("❌ Webhook ทั่วไปล้มเหลว:", error.message || error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}