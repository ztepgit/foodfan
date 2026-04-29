"use client";

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

export type Language = "en" | "th";

interface I18nContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  getCuisineName: (nation: string) => string;
}

const I18nContext = createContext<I18nContextType | null>(null);

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used within an I18nProvider");
  }
  return context;
}

interface I18nProviderProps {
  children: ReactNode;
  defaultLanguage?: Language;
}

export function I18nProvider({ children, defaultLanguage = "th" }: I18nProviderProps) {
  const [language, setLanguage] = useState<Language>(defaultLanguage);

  const t = useCallback(
    (key: string): string => {
      const translations = language === "th" ? thTranslations : enTranslations;
      return translations[key] || key;
    },
    [language]
  );

  const getCuisineName = useCallback(
    (nation: string): string => {
      const key = `cuisine.${nation}`;
      const translations = language === "th" ? thTranslations : enTranslations;
      return translations[key] || nation;
    },
    [language]
  );

  return (
    <I18nContext.Provider value={{ language, setLanguage, t, getCuisineName }}>
      {children}
    </I18nContext.Provider>
  );
}

// English translations
const enTranslations: Record<string, string> = {
  // Header
  "app.title": "Magic Food Wheel",
  "app.subtitle": "Spin to discover your next meal",
  "nav.hallOfFame": "Hall of Fame",
  "nav.signIn": "Sign In",
  "nav.signOut": "Sign Out",

  // Filters
  "filter.title": "Filters",
  "filter.priceRange": "Price Range",
  "filter.cuisine": "Cuisine",
  "filter.diningStyle": "Dining Style",
  "filter.all": "All",
  "filter.buffetOnly": "Buffet Only",
  "filter.nonBuffetOnly": "Non-Buffet Only",
  "filter.matches": "Menus",
  "filter.matchCount": "restaurants match",
  "filter.selectCuisine": "Select cuisine",

  // Cuisines
  "cuisine.all": "All Cuisines",
  "cuisine.thai": "Thai",
  "cuisine.japanese": "Japanese",
  "cuisine.chinese": "Chinese",
  "cuisine.italian": "Italian",
  "cuisine.korean": "Korean",
  "cuisine.indian": "Indian",
  "cuisine.mexican": "Mexican",
  "cuisine.american": "American",
  "cuisine.french": "French",
  "cuisine.vietnamese": "Vietnamese",

  // Wheel
  "wheel.spin": "SPIN!",
  "wheel.spinning": "Spinning",
  "wheel.noMatches": "No Matches",
  "wheel.noMatchesText": "No matches",
  "wheel.helpText": "Tap SPIN to let fate decide your next meal from",
  "wheel.matchingRestaurants": "matching restaurants",
  "wheel.preSpinText": "Tap to spin for today's menu",
  "wheel.revealPrefix": "Today you got",

  // Result banner
  "result.yourPick": "Your pick is",
  "result.spinAgain": "Spin Again",
  "result.buffet": "Buffet",
  "result.close": "Close result",

  // Stats
  "stats.live": "LIVE",
  "stats.totalVisits": "Total Visits",
  "stats.totalSpins": "Total Spins",
  "stats.today": "Today",
  "stats.spins": "spins",
  "stats.onlineNow": "Online Now",
  "stats.restaurants": "Restaurants",
  "stats.cuisines": "Cuisines",
  "stats.trending": "Trending",
  "stats.avgRating": "Avg Rating",
  "stats.avgPrice": "Avg Price",
  "stats.menus": "Menus",

  // Marquee
  "marquee.supporters": "Supporters",

  // Top Spenders
  "topSpenders.title": "Top Supporters",

  // Spin History
  "spinHistory.title": "Recent Wins",
  "spinHistory.live": "Live",
  "spinHistory.got": "got",
  "spinHistory.justNow": "just now",
  "spinHistory.minutesAgo": "m ago",
  "spinHistory.hoursAgo": "h ago",

  // Hall of Fame
  "hallOfFame.title": "Hall of Fame",
  "hallOfFame.search": "Search Top 100 Heroes Ranking...",
  "hallOfFame.supporters": "Supporters",
  "hallOfFame.total": "Total",
  "hallOfFame.noResults": "No supporters found",
  "hallOfFame.champion": "Champion",
  "hallOfFame.runnerUp": "Runner-up",
  "hallOfFame.thirdPlace": "3rd Place",
  "hallOfFame.top10": "Top 10",

  // Fun Facts
  "funFact.title": "Did you know?",
  "funFact.dismiss": "Dismiss",
  "funFact.1": "The average person makes over 200 food decisions daily!",
  "funFact.2": "Japanese cuisine has over 100 ways to say 'delicious'",
  "funFact.3": "Thai food uses all 5 taste senses in every dish",
  "funFact.4": "Pizza was once considered a peasant food in Italy",
  "funFact.5": "Korea has over 200 varieties of kimchi",
  "funFact.6": "The French eat about 500 million snails per year",
  "funFact.7": "Mexican food was the first cuisine to be recognized by UNESCO",
  "funFact.8": "India has the world's lowest meat consumption per capita",
  "funFact.9": "Sushi originally was a way to preserve fish, not a delicacy",
  "funFact.10": "Vietnamese pho takes 24 hours to make the broth properly",
  "funFact.11": "The fortune cookie was invented in California, not China",
  "funFact.12": "Italians eat pasta at least once a day on average",

  // Ads
  "ad.sponsored": "Sponsored",
  "ad.learnMore": "Learn More",
  "ad.tryNow": "Try Now",
  "ad.tipTitle": "Pro Tip",
  "ad.close": "Close",
};

// Thai translations
const thTranslations: Record<string, string> = {
  // Header
  "app.title": "วงล้อมหัศจรรย์",
  "app.subtitle": "หมุนเพื่อค้นหามื้ออาหารถัดไป",
  "nav.hallOfFame": "หอเกียรติยศ",
  "nav.signIn": "เข้าสู่ระบบ",
  "nav.signOut": "ออกจากระบบ",

  // Filters
  "filter.title": "ตัวกรอง",
  "filter.priceRange": "ช่วงราคา",
  "filter.cuisine": "ประเภทอาหาร",
  "filter.diningStyle": "สไตล์",
  "filter.all": "ทั้งหมด",
  "filter.buffetOnly": "บุฟเฟ่ต์เท่านั้น",
  "filter.nonBuffetOnly": "ไม่รวมบุฟเฟ่ต์",
  "filter.matches": "เมนู",
  "filter.matchCount": "ร้านอาหารที่ตรงกัน",
  "filter.selectCuisine": "เลือกประเภทอาหาร",

  // Cuisines
  "cuisine.all": "อาหารทุกประเภท",
  "cuisine.thai": "อาหารไทย",
  "cuisine.japanese": "อาหารญี่ปุ่น",
  "cuisine.chinese": "อาหารจีน",
  "cuisine.italian": "อาหารอิตาเลียน",
  "cuisine.korean": "อาหารเกาหลี",
  "cuisine.indian": "อาหารอินเดีย",
  "cuisine.mexican": "อาหารเม็กซิกัน",
  "cuisine.american": "อาหารอเมริกัน",
  "cuisine.french": "อาหารฝรั่งเศส",
  "cuisine.vietnamese": "อาหารเวียดนาม",

  // Wheel
  "wheel.spin": "หมุน!",
  "wheel.spinning": "กำลังหมุน",
  "wheel.noMatches": "ไม่พบผลลัพธ์",
  "wheel.noMatchesText": "ไม่พบเมนู",
  "wheel.helpText": "ลุ้นไปกับ",
  "wheel.matchingRestaurants": "ร้านอาหารที่ตรงกัน",
  "wheel.preSpinText": "กดเพื่อสุ่มเมนูวันนี้",
  "wheel.revealPrefix": "วันนี้คุณได้",

  // Result banner
  "result.yourPick": "ปิ๊งป่อง!",
  "result.spinAgain": "หมุนอีกครั้ง",
  "result.buffet": "บุฟเฟ่ต์",
  "result.close": "ปิดผลลัพธ์",

  // Stats
  "stats.live": "สด",
  "stats.totalVisits": "ยอดเข้าชม",
  "stats.totalSpins": "ยอดหมุน",
  "stats.today": "วันนี้",
  "stats.spins": "ครั้ง",
  "stats.onlineNow": "ออนไลน์",
  "stats.restaurants": "ร้านอาหาร",
  "stats.cuisines": "ประเภท",
  "stats.trending": "ยอดนิยม",
  "stats.avgRating": "คะแนนเฉลี่ย",
  "stats.avgPrice": "ราคาเฉลี่ย",
  "stats.menus": "เมนู",

  // Marquee
  "marquee.supporters": "ผู้สนับสนุน",

  // Top Spenders
  "topSpenders.title": "ผู้สนับสนุนหลัก",

  // Spin History
  "spinHistory.title": "ผลล่าสุด",
  "spinHistory.live": "สด",
  "spinHistory.got": "ได้",
  "spinHistory.justNow": "เมื่อกี้",
  "spinHistory.minutesAgo": "นาทีที่แล้ว",
  "spinHistory.hoursAgo": "ชั่วโมงที่แล้ว",

  // Hall of Fame
  "hallOfFame.title": "หอเกียรติยศ",
  "hallOfFame.search": "ค้นหาผู้กล้า100อันดับแรก...",
  "hallOfFame.supporters": "ผู้สนับสนุน",
  "hallOfFame.total": "รวม",
  "hallOfFame.noResults": "ไม่พบผู้สนับสนุน",
  "hallOfFame.champion": "แชมป์",
  "hallOfFame.runnerUp": "รองแชมป์",
  "hallOfFame.thirdPlace": "อันดับ 3",
  "hallOfFame.top10": "10 อันดับแรก",

  // Fun Facts
  "funFact.title": "รู้หรือไม่?",
  "funFact.dismiss": "ปิด",
  "funFact.1": "คนเราตัดสินใจเรื่องอาหารมากกว่า 200 ครั้งต่อวัน!",
  "funFact.2": "อาหารญี่ปุ่นมีคำว่า 'อร่อย' มากกว่า 100 แบบ",
  "funFact.3": "อาหารไทยใช้ประสาทสัมผัสทั้ง 5 ในทุกจาน",
  "funFact.4": "พิซซ่าเคยเป็นอาหารของชาวบ้านในอิตาลี",
  "funFact.5": "เกาหลีมีกิมจิมากกว่า 200 ชนิด",
  "funFact.6": "คนฝรั่งเศสกินหอยทากประมาณ 500 ล้านตัวต่อปี",
  "funFact.7": "อาหารเม็กซิกันเป็นอาหารแรกที่ UNESCO รับรอง",
  "funFact.8": "อินเดียบริโภคเนื้อสัตว์ต่อหัวต่ำที่สุดในโลก",
  "funFact.9": "ซูชิเดิมทีเป็นวิธีถนอมอาหาร ไม่ใช่อาหารหรู",
  "funFact.10": "เฝอเวียดนามใช้เวลาต้มน้ำซุป 24 ชั่วโมง",
  "funFact.11": "คุกกี้เสี่ยงทายถูกประดิษฐ์ในแคลิฟอร์เนีย ไม่ใช่จีน",
  "funFact.12": "คนอิตาลีกินพาสต้าอย่างน้อยวันละครั้ง",

  // Ads
  "ad.sponsored": "โฆษณา",
  "ad.learnMore": "เรียนรู้เพิ่มเติม",
  "ad.tryNow": "ลองเลย",
  "ad.tipTitle": "เคล็ดลับ",
  "ad.close": "ปิด",
};
