// scripts/seed.ts
import 'dotenv/config'; // 🌟 บังคับโหลด .env ตั้งแต่เริ่ม
import { db } from "../src/db/index"; // 🌟 นำเข้า DB Instance ของเรา
import { v4 as uuidv4 } from "uuid";
import { stats, donators } from "../src/db/schema";
import { v4 as uuid } from "uuid";

async function seed() {
  console.log("🌱 เริ่มต้นการ Seed ข้อมูล...");

  // ✅ 1. สร้าง Global Stats เริ่มต้น (ดูน่าเล่น ไม่เวอร์)
  await db.insert(stats).values({
    id: "global",
    totalVisits: 2843,
    totalSpins: 1762,
  }).onConflictDoNothing();

  // ✅ 2. สร้าง Fake Donors 97 คน (ชื่อไม่ซ้ำ เพื่อไม่ให้ยอดทบกันใน Hall of Fame)
  const amounts = [10, 20, 22, 48, 50, 100, 150, 200, 300];
  
  // ลิสต์รายชื่อ 97 คนที่ไม่ซ้ำกัน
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
    "Anthony", "Susan", "บาจิระ", "Matthew", "แครี่ขี้ตกใจ", "แจมินชินแล้ว", "Yang Yang", "Zhao Min",
    "Huang Lei", "เกิดมาเพื่อคูลดาวน์", "โรมมิ่งวิ่งหนีเพื่อน", "Xu Jing", "อิลิยามาแน่", "Ma Chao", "แครี่ซอยขี้แตก", "อิโตชิ ซาเอะ", "Lin Tao",
    "Guo Ping", "Tony"
  ];

  // Map สร้างข้อมูลโดยดึงชื่อตาม index ตรงๆ
  const fakeData = fakeNames.map((name) => {
    // 🌟 สุ่มว่าจะให้คนนี้มี Avatar รูปภาพ (DiceBear) หรือไม่มี (ให้ระบบไป Fallback แสดงตัวอักษรแทน)
    // โอกาส 70% ที่จะมีรูป Avatar จาก DiceBear (เพื่อให้สมจริงว่ามีบางคนไม่ได้ตั้งรูป)
    const hasAvatar = Math.random() > 0.3;
    
    // แปลงชื่อที่มีเว้นวรรคให้เป็น Format ที่ปลอดภัยสำหรับ URL
    const safeSeedName = encodeURIComponent(name.replace(/\s+/g, ''));

    // 🌟 สุ่มจำนวนเงิน
    const randomAmount = amounts[Math.floor(Math.random() * amounts.length)];
    
    return {
      id: uuidv4(), // 🌟 ใส่ ID ของ Row หลักด้วย
      userId: uuidv4(), // Fake User ID
      name: name,
      // 🌟 ใช้สไตล์ 'adventurer' แบบเดียวกับหน้า Setup แต่ใช้ชื่อของตัวเองเป็น Seed
      avatarUrl: hasAvatar ? `https://api.dicebear.com/7.x/adventurer/svg?seed=${safeSeedName}` : null,
      // 🌟 แปลงให้เป็น String เพราะ schema ระบุเป็น Decimal 
      amount: String(randomAmount),
      //amount: amounts[Math.floor(Math.random() * amounts.length)],
      paymentId: uuid(), // Mock payment ID
      createdAt: new Date(Date.now() - Math.random() * 1000 * 60 * 60 * 24 * 7), // สุ่มย้อนหลัง 7 วัน
    };
  });

  try {
    await db.insert(donators).values(fakeData);
    console.log("✅ Seed ข้อมูลสำเร็จ! (Stats + 97 Donators พร้อม Avatar)");
  } catch (error) {
    console.error("❌ เกิดข้อผิดพลาด:", error);
  }finally {
    process.exit(0); // 🌟 บังคับปิด Script เมื่อเสร็จสิ้น (ถ้าไม่ใส่บางทีมันจะค้าง)
  }
}


seed();