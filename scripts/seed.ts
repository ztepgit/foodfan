// scripts/seed.ts
import { config } from 'dotenv';
config({ path: '.env.local' });
import { client, db } from "../src/db";
import { v4 as uuidv4 } from "uuid";
import { stats, payments, users } from "../src/db/schema";
import { inArray, like } from "drizzle-orm";

const DEFAULT_AVATARS = [
    "https://api.dicebear.com/7.x/adventurer/svg?seed=Aneka",
    "https://api.dicebear.com/7.x/adventurer/svg?seed=Felix",
    "https://api.dicebear.com/9.x/adventurer/svg?seed=Oliver",
    "https://api.dicebear.com/7.x/adventurer/svg?seed=Milo",
    "https://api.dicebear.com/7.x/adventurer/svg?seed=Jasper",
    "https://api.dicebear.com/9.x/adventurer/svg?seed=Jocelyn",
    "https://api.dicebear.com/9.x/adventurer/svg?seed=Mason",
    "https://api.dicebear.com/7.x/adventurer/svg?seed=Jameson",
    "https://api.dicebear.com/9.x/adventurer/svg?seed=Andrea",
    "https://api.dicebear.com/7.x/adventurer/svg?seed=Cookie",
    "https://api.dicebear.com/9.x/adventurer/svg?seed=Annabelle",
    "https://api.dicebear.com/9.x/adventurer/svg?seed=Jude"
];

async function seed() {
    console.log("🌱 เริ่มต้นการ Seed ข้อมูล...");

    try {
        // ==========================================
        // 🌟 STEP 1: ล้างข้อมูล Seed เก่า (Idempotent)
        // ==========================================
        console.log("🗑️ ล้างข้อมูล Payments จำลองเดิม...");
        // ลบเฉพาะบิลที่มาจาก seed เท่านั้น (ปกป้องข้อมูลคนโดเนทจริง)
        await db.delete(payments).where(inArray(payments.source, ['seed', 'migration_seed']));

        console.log("🗑️ ล้างข้อมูล Users จำลองเดิม...");
        // ลบ Users ที่มีอีเมลลงท้ายด้วย @fake.seed
        await db.delete(users).where(like(users.email, '%@fake.seed'));

        // ==========================================
        // 📊 STEP 2: อัปเดตตาราง Stats
        // ==========================================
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

        // ==========================================
        // 👥 STEP 3: สร้าง Fake Users & Payments
        // ==========================================
        const amounts = [5, 9, 10, 20, 22, 25, 40, 48, 50,80,100];
        const fakeNames = [
            "Nok", "Beam", "Ploy", "Game", "Mild", "Bank", "Fah", "Ice", "Tee", "Boss",
            "June", "Nine", "Jerry Freeman", "Morgan Wang", "Alice Chen", "อิซากิคริทุกดอก",
            "Kittipong", "Mew", "Nat", "Jane", "สมหมาย สายเบิร์น", "David G.", "Ken", "Toey",
            "Sarah Connor", "ชิโด้ลูกพ่อ", "Earth", "Mint", "Ohm", "Mike", "Alex", "Pop",
            "Mook", "May", "Bell", "Nan", "ไคเซอร์อิมแพ็ค", "New", "Nut", "Baitoey", "Fern", "Fon",
            "Aom", "Ann", "Phet", "Poom", "Sun", "Sky", "Win", "Mac", "Peak", "Pun",
            "อิโตชิ ริน", "James", "Art", "Big", "Boy", "Dear", "Don", "Eve", "เซี่ยเหลียน", "ฮวาเฉิง",
            "John D.", "สวรรค์ประทานพร", "Human Moke", "Emily W.", "Michael G.", "William", "Mary", "Patricia",
            "Thomas", "Jennifer", "ไก่ย่างบางตาล", "Elizabeth", "Chris T.", "Linda G.", "Matthew", "ม่วนจอยคอยลาส",
            "Anthony", "Susan", "บาจิระ", "เมจปากแจ๋ว", "แครี่ขี้ตกใจ", "แจมินชินแล้ว", "Yang Yang", "Zhao Min",
            "Huang Lei", "เกิดมาเพื่อคูลดาวน์", "โรมมิ่งวิ่งหนีเพื่อน", "Xu Jing", "อิลิยามาแน่", "Ma Chao", "แครี่ซอยขี้แตก", "อิโตชิ ซาเอะ", "Lin Tao",
            "Guo Ping", "Tony"
        ];

        const fakeUsers: any[] = [];
        const fakePayments: any[] = [];

        fakeNames.forEach((name, index) => {
            const hasAvatar = Math.random() > 0.3;
            let avatarUrl = null;
            if (hasAvatar) {
                const randomAvatarIndex = Math.floor(Math.random() * DEFAULT_AVATARS.length);
                avatarUrl = DEFAULT_AVATARS[randomAvatarIndex];
            }

            const randomAmount = amounts[Math.floor(Math.random() * amounts.length)];
            const randomDate = new Date(Date.now() - Math.random() * 1000 * 60 * 60 * 24 * 7);
            
            // 🌟 3.1 สร้าง User ID ตรงนี้เพื่อใช้เชื่อมต่อระหว่าง 2 ตาราง
            const userId = uuidv4();

            // เตรียมข้อมูลลงตาราง users
            fakeUsers.push({
                id: userId,
                email: `user_${index}_${uuidv4().substring(0, 8)}@fake.seed`, // ป้องกัน Email ซ้ำ
                name: name,
                avatarUrl: avatarUrl,
                createdAt: randomDate,
                updatedAt: randomDate,
            });

            // เตรียมข้อมูลลงตาราง payments (Single Source of Truth)
            fakePayments.push({
                id: uuidv4(),
                userId: userId,
                amount: randomAmount.toString(),
                status: 'verified', // ✅ โดเนทสำเร็จแล้ว
                source: 'seed',     // ✅ เป็นข้อมูลจำลอง เพื่อให้ลบง่ายในอนาคต
                createdAt: randomDate,
                verifiedAt: randomDate,
            });
        });

        console.log(`👤 กำลัง Insert ${fakeUsers.length} Users...`);
        await db.insert(users).values(fakeUsers);

        console.log(`💳 กำลัง Insert ${fakePayments.length} Payments...`);
        await db.insert(payments).values(fakePayments);

        console.log("✅ Seed ข้อมูลสำเร็จทั้งหมด!");
    } catch (error) {
        console.error("❌ เกิดข้อผิดพลาดในการ Seed:", error);
    } finally {
        console.log("🔌 ปิด Connection Database...");
        await client.end();
        process.exit(0);
    }
}

seed();