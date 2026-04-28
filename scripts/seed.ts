// scripts/seed.ts
import { config } from 'dotenv';
config({ path: '.env.local' });
import { client, db } from "../src/db";
import { v4 as uuidv4 } from "uuid";
import { stats, donators } from "../src/db/schema";

async function seed() {
    console.log("🌱 เริ่มต้นการ Seed ข้อมูล...");

    try {
        // 🌟 1. ล้างข้อมูลเก่าก่อนเสมอ (ป้องกันการรัน Script ซ้ำแล้วข้อมูลเบิ้ลเป็น 200 คน)
        console.log("🗑️ ล้างข้อมูล donators เดิม...");
        await db.delete(donators);

        // ✅ 2. สร้าง Global Stats แบบ Guarantee (มี Row เดียวเสมอ)
        console.log("📊 อัปเดตตาราง Stats...");
        await db
            .insert(stats)
            .values({
                id: "global",
                totalVisits: 2843,
                totalSpins: 1762,
            })
            .onConflictDoUpdate({
                target: stats.id,
                set: {
                    totalVisits: 2843,
                    totalSpins: 1762,
                    updatedAt: new Date(),
                },
            });

        // ✅ 3. สร้าง Fake Donors 97 คน (ชื่อไม่ซ้ำ เพื่อไม่ให้ยอดทบกันใน Hall of Fame)
        const amounts = [10, 20, 22, 48, 50, 100, 150, 200, 300];

        // ลิสต์รายชื่อ 97 คนที่ไม่ซ้ำกัน (แก้ Matthew ซ้ำแล้ว)
        const fakeNames = [
            "Nok", "Beam", "Ploy", "Game", "Mild", "Bank", "Fah", "Ice", "Tee", "Boss",
            "June", "Nine", "Jerry Freeman", "Morgan Wang", "Alice Chen", "อิซากิคริทุกดอก",
            "Kittipong", "Mew", "Nat", "Jane", "สมหมาย สายเบิร์น", "David G.", "Ken", "Toey",
            "Sarah Connor", "ชิโด้ลูกพ่อ", "Earth", "Mint", "Ohm", "Mike", "Alex", "Pop",
            "Mook", "May", "Bell", "Nan", "ไคเซอร์อิมแพ็ค", "New", "Nut", "Baitoey", "Fern", "Fon",
            "Aom", "Ann", "Phet", "Poom", "Sun", "Sky", "Win", "Mac", "Peak", "Pun",
            "อิโตชิ ริน", "James", "Art", "Big", "Boy", "Dear", "Don", "Eve", "Frame", "Fluke",
            "John D.", "Jane S.", "Human Moke", "Emily W.", "Michael G.", "William", "Mary", "Patricia",
            "Thomas", "Jennifer", "ไก่ย่างบางตาล", "Elizabeth", "Chris T.", "Linda G.", "Matthew", "ม่วนจอยคอยลาส",
            "Anthony", "Susan", "บาจิระ", "เมจปากแจ๋ว", "แครี่ขี้ตกใจ", "แจมินชินแล้ว", "Yang Yang", "Zhao Min", // 🌟 เปลี่ยน Matthew ตัวที่สองเป็น "เมจปากแจ๋ว"
            "Huang Lei", "เกิดมาเพื่อคูลดาวน์", "โรมมิ่งวิ่งหนีเพื่อน", "Xu Jing", "อิลิยามาแน่", "Ma Chao", "แครี่ซอยขี้แตก", "อิโตชิ ซาเอะ", "Lin Tao",
            "Guo Ping", "Tony"
        ];

        // Map สร้างข้อมูลโดยดึงชื่อตาม index ตรงๆ
        const fakeData = fakeNames.map((name) => {
            // 🌟 สุ่มว่าจะให้คนนี้มี Avatar รูปภาพ (DiceBear) หรือไม่มี
            const hasAvatar = Math.random() > 0.3;

            // แปลงชื่อให้เป็น Format ที่ปลอดภัยสำหรับ URL
            const safeSeedName = encodeURIComponent(name.replace(/\s+/g, ''));

            // 🌟 สุ่มจำนวนเงิน
            const randomAmount = amounts[Math.floor(Math.random() * amounts.length)];

            return {
                id: uuidv4(),
                // 🔥 HYBRID: ปล่อยเป็น null สำหรับ Fake Data เพื่อไม่ให้ติด FK Error
                userId: null,
                name: name,
                avatarUrl: hasAvatar ? `https://api.dicebear.com/7.x/adventurer/svg?seed=${safeSeedName}` : null,
                // 🌟 แก้ Intentional String Conversion สำหรับ Database type decimal ให้ถูกต้องและปลอดภัย
                amount: randomAmount.toString(),
                paymentId: null, // 🌟 สำคัญ: เปลี่ยนเป็น null เพื่อไม่ให้ติด Error Foreign Key ของตาราง payments
                createdAt: new Date(Date.now() - Math.random() * 1000 * 60 * 60 * 24 * 7), // สุ่มย้อนหลัง 7 วัน
            };
        });

        console.log("👥 กำลัง Insert ข้อมูล 97 รายการลง Database...");
        await db.insert(donators).values(fakeData);

        console.log("✅ Seed ข้อมูลสำเร็จทั้งหมด!");
    } catch (error) {
        console.error("❌ เกิดข้อผิดพลาด:", error);
    } finally {
        // 🌟 4. ปิด Connection ตอนจบเสมอ ป้องกัน Process ค้างใน CI/CD
        console.log("🔌 ปิด Connection Database...");
        await client.end();
        process.exit(0);
    }
}

seed();