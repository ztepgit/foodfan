// src/i18n/context.tsx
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
  "app.title": "Foodfan",
  "app.subtitle": "Spin It.",
  "nav.hallOfFame": "Hall of Fame",
  "nav.signIn": "Sign In",
  "nav.signOut": "Sign Out",
  // 🌟 เพิ่มคีย์ใหม่ตรงนี้
  "nav.wheelMode": "Mode",
  "nav.listMode": "List Mode",
  "nav.wheelRandom": "Random",
  "nav.wheelCustom": "Custom",
  "nav.updateProfile": "Update Profile",
  "nav.donateScreen": "Donate On Screen!",
  "nav.checking": "Checking...",
  "nav.navigating": "Navigating...",

  "nav.inbox": "Inbox",
  "inbox.title": "Messages",
  "inbox.empty": "No conversations yet",
  "inbox.emptyHint": "Click on any supporter in the Hall of Fame to start a chat.",
  "inbox.error": "Failed to load messages",
  "inbox.retry": "Try Again",
  "inbox.noMessages": "No messages yet",
  "inbox.openConversation": "Open Conversation",
  "inbox.closeConversation": "Close conversation",
  "inbox.searchPlaceholder": "Search Foodfan ID (e.g. boyza123 or @boyza123)",
  "inbox.clearSearch": "Clear search",
  "inbox.searchMinChars": "Type at least {min} characters to search Foodfan ID",
  "inbox.searching": "Searching users...",
  "inbox.searchError": "Failed to search users",
  "inbox.searchEmpty": "No users found",
  "inbox.searchEmptyHint": "Check the Foodfan ID spelling and try again",
  "profile.foodfanIdHint": "Use {min}-{max} English letters (a-z) or numbers (0-9) without @. Can be changed once every 30 days.",
  "profile.foodfanIdLocked": "You can change your Foodfan ID again on",
  "profile.daysRemaining": "days remaining",
  "profile.bioLabel": "Bio",
  "profile.bioPlaceholder": "Tell others a little about yourself or your favorite food...",
  "profile.socialLinksLabel": "Social Links (Optional)",
  "profile.photosLabel": "Profile Photos",
  "profile.addPhotoBtn": "Add Photo",
  "profile.photosEmptyHint": "Add up to 4 photos to showcase on your public profile.",
  "profile.photosMaxError": "You can upload up to 4 photos",
  "profile.photoTypeError": "Only JPG, PNG, WEBP, or GIF images are supported",
  "publicProfile.backHome": "Home",
  "publicProfile.editProfile": "Edit Profile",
  "publicProfile.sendMessage": "Send Message",
  "publicProfile.photosTitle": "Photos",
  "chat.read": "Read",

  // Filter Panel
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

  "filter.snackLabel": "Category (Meal/Snack)",
  "filter.snackAll": "All",
  "filter.snackMain": "Main Meal",
  "filter.snackOnly": "Snack",

  "filter.dessertLabel": "Food Type (Savory/Dessert)",
  "filter.dessertAll": "All",
  "filter.dessertSavory": "Savory",
  "filter.dessertOnly": "Dessert",

  "filter.noodleLabel": "Noodles",
  "filter.noodleAll": "All",
  "filter.noodleYes": "Noodles",
  "filter.noodleNo": "No Noodles",

  "filter.spicyLabel": "Spiciness",
  "filter.spicyAll": "All",
  "filter.spicyYes": "Spicy",
  "filter.spicyNo": "Non-Spicy",

  "filter.speedLabel": "Serving Speed",
  "filter.speedAll": "All",
  "filter.speedFast": "Fast Food",
  "filter.speedSlow": "Can Wait",

  "filter.typeLabel": "Dining Style",
  "filter.typeAll": "All",
  "filter.typeSingle": "Single Dish",
  "filter.typeShared": "Shared Meal",

  "filter.cleanLabel": "Clean Food",
  "filter.cleanAll": "All",
  "filter.cleanYes": "Clean",
  "filter.cleanNo": "Not Clean",

  "filter.vegetarianLabel": "Vegetarian",
  "filter.vegAll": "All",
  "filter.vegYes": "Vegetarian",
  "filter.vegNo": "Non-Vegetarian",

  "filter.veganLabel": "Vegan",
  "filter.veganAll": "All",
  "filter.veganYes": "Vegan",
  "filter.veganNo": "Non-Vegan",

  "filter.veganJLabel": "Jay (Chinese Vegan)",
  "filter.veganJTooltipHint": "(No pungent vegetables)",
  "filter.veganJTooltipTitle": "5 Pungent Vegetables:",
  "filter.veganJItem1": "• Garlic",
  "filter.veganJItem2": "• All types of onions",
  "filter.veganJItem3": "• Chinese scallions",
  "filter.veganJItem4": "• Chives",
  "filter.veganJItem5": "• Tobacco",
  "filter.veganJAll": "All",
  "filter.veganJYes": "Jay",
  "filter.veganJNo": "Not Jay",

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
  "wheel.noMatchesTitle": "No menus found",
  "wheel.noMatchesDesc": "Please adjust your filters and try again.",

  // Result banner
  "result.yourPick": "Your pick is",
  "result.spinOk": "OK",
  "result.buffet": "Buffet",
  "result.close": "Close result",
  "result.categoryLabel": "Category: ",
  "result.nearMe": "near me",
  "result.findNearMe": 'Find "{menu}" near me',
  "result.spicyTag": "Spicy",
  "result.fastTag": "Fast",
  "result.singleDishTag": "Single Dish",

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
  "marquee.empty1": "No kind souls yet...",
  "marquee.empty2": "Be the first! ❤️",
  "marquee.empty3": "Spin the wheel while you wait!",
  "marquee.loading": "Loading...",

  // Top Spenders
  "topSpenders.title": "Top Supporters",

  // Spin History
  "spinHistory.title": "Recent Wins",
  "spinHistory.live": "Live",
  "spinHistory.got": "got",
  "spinHistory.justNow": "just now",
  "spinHistory.minutesAgo": "m ago",
  "spinHistory.hoursAgo": "h ago",
  "spinHistory.you": "You",
  "spinHistory.noHistory": "No spin history yet",
  "spinHistory.anonymous": "Anonymous Spinner",

  // Hall of Fame
  "hallOfFame.title": "Hall of Fame",
  "hallOfFame.search": "Search Supporters...",
  "hallOfFame.supporters": "Supporters",
  "hallOfFame.total": "Total",
  "hallOfFame.noResults": "No supporters found",
  "hallOfFame.champion": "Champion",
  "hallOfFame.runnerUp": "Runner-up",
  "hallOfFame.thirdPlace": "3rd Place",
  "hallOfFame.top10": "Top 10",
  "hallOfFame.searching": "Searching supporters...",
  "hallOfFame.noSearchResults": "No supporters matched your search",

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

  // Donate
  "donate.anonymous": "Anonymous",
  "donate.toastSuccessTitle": "🎉 Thank you!",
  "donate.toastSuccessDesc": "Payment successfully processed.",
  "donate.toastProfileError": "Failed to load profile data",
  "donate.toastInvalidAmount": "Please enter a valid amount",
  "donate.toastErrorTitle": "Error occurred",
  "donate.toastErrorDesc": "Unable to connect to the payment system",
  "donate.processing": "Processing your payment...",
  "donate.previewTitle": "Check your look before going live!",
  "donate.previewDesc": "This info will appear on the Hall of Fame and your thank you banner.",
  "donate.displayName": "Display Name",
  "donate.unnamed": "Unnamed",
  "donate.previewNotice": "This name and photo will be visible to everyone on the site after your donation.",
  "donate.useProfileBtn": "Use this profile & Proceed",
  "donate.editProfileBtn": "Edit name/photo first",
  "donate.paymentTitle": "Donate on Screen!",
  "donate.paymentDesc": "Enter the amount you wish to support",
  "donate.customAmount": "Custom",
  "donate.enterAmount": "Enter amount (THB)",
  "donate.amountPlaceholder": "e.g. 20",
  "donate.minAmount": "Minimum 10 THB",
  "donate.redirecting": "Redirecting to payment...",
  "donate.confirmBtn": "Confirm Donation",

  // Celebration Banner
  "celebration.saveSuccessTitle": "📸 Image saved successfully!",
  "celebration.saveSuccessDesc": "Thank you for supporting Foodfan.",
  "celebration.saveErrorTitle": "❌ Error occurred",
  "celebration.saveErrorDesc": "Unable to save the image. Please try again.",
  "celebration.thankYouTop": "THANK YOU",
  "celebration.thankYouBottom": "FOR SUPPORTING OUR SERVER",
  "celebration.khun": "K.",
  "celebration.supported": "Supported",
  "celebration.pali": "Manapatayee Lapatae Manapung",
  "celebration.translation": "The giver of pleasant things receives pleasant things",
  "celebration.savingImage": "Saving image...",
  "celebration.saveImageBtn": "Save this memory",
  "celebration.backBtn": "Back to the wheel",

  // Login
  "login.errorTitle": "❌ Login Failed",
  "login.errorDescDefault": "The link might be expired or an error occurred. Please try again.",
  "login.toastEnterEmail": "Please enter your email",
  "login.emailSentTitle": "✅ Email Sent",
  "login.emailSentDesc": "Please check your inbox to log in",
  "login.formTitle": "Log in to Foodfan",
  "login.formDesc": "Spin the wheel for delicious food and save your favorite restaurants",
  "login.googleBtn": "Continue with Google",
  "login.orEmail": "Or use email",
  "login.emailLabel": "Enter your email",
  "login.magicLinkBtn": "Log in with Email Link",
  "login.policyPreText": "By logging in, you agree to our",
  "login.policyLink": "Privacy Policy",
  "login.policyPostText": "",

  // Profile Setup
  "profile.fileTooLarge": "File too large",
  "profile.fileSizeLimit": "Please select an image smaller than 5MB",
  "profile.cropError": "Error cropping image",
  "profile.nameRequired": "Please enter your name",
  "profile.uploadError": "Failed to upload image",
  "profile.saveSuccessTitle": "🎉 Success!",
  "profile.saveSuccessDesc": "Profile saved successfully",
  "profile.saveErrorTitle": "❌ Error occurred",
  "profile.saveErrorDesc": "Unable to save profile data",
  "profile.preparing": "Preparing data...",
  "profile.backToDonate": "Back to Donate",
  "profile.cancel": "Cancel",
  "profile.confirmCrop": "Confirm Crop",
  "profile.title": "Profile Setup",
  "profile.descDonate": "Get ready before putting your name on the Hall of Fame!",
  "profile.descNormal": "One last step! Let everyone know who you are.",
  "profile.chooseAvatar": "Choose or upload an avatar",
  "profile.uploadNew": "Upload new",
  "profile.displayNameLabel": "Display Name",
  "profile.namePlaceholder": "e.g. John Doe",
  "profile.nameMaxLength": "Max 30 characters",
  "profile.saving": "Saving...",
  "profile.saveDonateBtn": "Save & Go Donate!",
  "profile.saveNormalBtn": "Save & Find Food!",

  // Wheel Categories
  "category.rice": "🍚 Rice",
  "category.noodle": "🍜 Noodle",
  "category.grill": "🍖 Grill",
  "category.spicy": "🌶 Spicy",
  "category.soup": "🍲 Soup",
  "category.fast": "⚡ Fast Food",
  "category.heavy": "🥓 Heavy",
  "category.light": "🥗 Light",
  "category.buffet": "🍲 Buffet",
  "category.random": "🎲 Random",

  // Custom Wheel Input
  "customWheel.title": "Create Your Own Wheel",
  "customWheel.subtitle": "Use it to randomize names, prizes, or anything else!",
  "customWheel.inputLabel": "Items to randomize",
  "customWheel.placeholder": "e.g.,What's for dinner?",
  "customWheel.emptyList": "No items yet",
  "customWheel.emptyHint": "Type and press + to add options",

  // Default Custom Wheel Items
  "Crispy Pork Basil": "Crispy Pork Basil",
  "Shabu": "Shabu",
  "Papaya Salad": "Papaya Salad",
  "Pizza": "Pizza",
  "Fried Rice": "Fried Rice",

  // Footer
  "footer.privacyPolicy": "Privacy Policy",
  "footer.cookieSettings": "Cookie Settings",

  // Privacy Policy
  "privacy.title": "Privacy Policy",
  "privacy.lastUpdated": "Last Updated: May 20, 2026",
  "privacy.intro": "Foodfan is committed to protecting your privacy. This policy explains how we collect, use, and safeguard your Personal Data.",
  "privacy.section1.title": "1. Information We Collect",
  "privacy.section1.description": "When you use our website or log in, we may collect the following information:",
  "privacy.section1.email": "Email Address",
  "privacy.section1.emailDescription": "Used for authentication and essential communications.",
  "privacy.section1.publicProfile": "Public Profile",
  "privacy.section1.publicProfileDescription": "Such as your name and profile picture associated with your account for display purposes.",
  "privacy.section1.technical": "Technical Information",
  "privacy.section1.technicalDescription": "Such as Cookies, device information, and IP addresses to ensure the basic functionality of the website.",
  "privacy.section2.title": "2. How We Use Your Information",
  "privacy.section2.description": "We use your information for the following purposes:",
  "privacy.section2.account": "Account Management",
  "privacy.section2.accountDescription": "To provide accurate user authentication and membership services.",
  "privacy.section2.personalization": "Personalization",
  "privacy.section2.personalizationDescription": "To save your usage history and personal preferences.",
  "privacy.section2.security": "Security",
  "privacy.section2.securityDescription": "To prevent unauthorized access and maintain system security.",
  "privacy.section2.noSale": "We strictly do not sell or share your Personal Data with third parties for advertising purposes.",
  "privacy.section3.title": "3. Cookies",
  "privacy.section3.description": "Our website uses cookies to remember your login session and track basic usage statistics. You can configure your browser to decline cookies at any time.",
  "privacy.section4.title": "4. Data Security",
  "privacy.section4.description": "We implement international standard security measures to protect your Personal Data from unauthorized access.",
  "privacy.section5.title": "5. Data Subject Rights",
  "privacy.section5.description": "In accordance with the PDPA, you have the following rights:",
  "privacy.section5.access": "The right to access and request a copy of your Personal Data.",
  "privacy.section5.correct": "The right to request the correction of inaccurate or incomplete data.",
  "privacy.section5.delete": "The right to request Account Deletion or data suspension.",
  "privacy.section6.title": "6. Contact Us",
  "privacy.section6.description": "If you have any questions regarding this Privacy Policy, please contact us through the channels provided on our website.",
  "privacy.backHome": "Back to Home",

  // Cookie Banner
  "cookie.bannerText": "We use cookies to ensure our website works properly and to improve your experience.",
  "cookie.settings": "Cookie Settings",
  "cookie.privacyPolicy": "Privacy Policy",
  "cookie.rejectAll": "Reject All",
  "cookie.acceptAll": "Accept All",

  // Cookie Settings Modal
  "cookieModal.title": "Cookie Settings",
  "cookieModal.description": "Choose which types of cookies you allow us to use. \"Reject All\" will only keep strictly necessary cookies.",
  "cookieModal.essentialTitle": "Strictly Necessary (Essential)",
  "cookieModal.essentialDesc": "Essential cookies required for login and security (Security/CSRF) to function properly.",
  "cookieModal.functionalTitle": "Functional Cookies",
  "cookieModal.functionalDesc": "Helps us remember your food filters and screen preferences for a smoother experience next time.",
  "cookieModal.analyticsTitle": "Analytics Cookies",
  "cookieModal.analyticsDesc": "Helps us understand website usage, such as random spin statistics, to improve FoodWheel.",
  "cookieModal.cancel": "Cancel",
  "cookieModal.save": "Save Preferences",

  // Friend Search
  "friendSearch.title": "Friends",
  "friendSearch.searchByName": "Search by Name",
  "friendSearch.searchById": "Search by ID",
  "friendSearch.searchByFoodfanIdAria": "Search by Foodfan ID",
  "friendSearch.idPlaceholder": "Enter Foodfan ID e.g. boyza123",
  "friendSearch.namePlaceholder": "Enter name to search...",
  "friendSearch.searchButton": "Search",
  "friendSearch.searchingByIdLabel": "Searching by ID:",
  "friendSearch.searchingByNameLabel": "Searching by name:",
  "friendSearch.emptyPromptTitle": "Find friends to start chatting",
  "friendSearch.emptyPromptHint": "Choose search by name or Foodfan ID above, then press Search",

};

// Thai translations
const thTranslations: Record<string, string> = {
  // Header
  "app.title": "Foodfan",
  "app.subtitle": "วงล้อมหัศจรรย์",
  "nav.hallOfFame": "หอเกียรติยศ",
  "nav.signIn": "เข้าสู่ระบบ",
  "nav.signOut": "ออกจากระบบ",
  // 🌟 เพิ่มคีย์ใหม่ตรงนี้
  "nav.wheelMode": "โหมดวงล้อ",
  "nav.listMode": "โหมดรายการ",
  "nav.wheelRandom": "สุ่มอาหาร",
  "nav.wheelCustom": "กำหนดเอง",
  "nav.updateProfile": "อัปเดตโปรไฟล์",
  "nav.donateScreen": "โดเนทขึ้นจอ!",
  "nav.checking": "กำลังเช็ค...",
  "nav.navigating": "กำลังไป...",

  "nav.inbox": "กล่องข้อความ",
  "inbox.title": "กล่องข้อความ",
  "inbox.empty": "ยังไม่มีบทสนทนา",
  "inbox.emptyHint": "กดที่ชื่อผู้สนับสนุนในหอเกียรติยศเพื่อเริ่มพูดคุยได้เลย",
  "inbox.error": "ไม่สามารถโหลดกล่องข้อความได้",
  "inbox.retry": "ลองใหม่",
  "inbox.noMessages": "ยังไม่มีข้อความ",
  "inbox.openConversation": "เปิดบทสนทนา",
  "inbox.closeConversation": "ปิดบทสนทนา",
  "inbox.searchPlaceholder": "ค้นหา Foodfan ID (เช่น boyza123 หรือ @boyza123)",
  "inbox.clearSearch": "ล้างการค้นหา",
  "inbox.searchMinChars": "พิมพ์อย่างน้อย {min} ตัวอักษรเพื่อค้นหา Foodfan ID",
  "inbox.searching": "กำลังค้นหาผู้ใช้...",
  "inbox.searchError": "ค้นหาผู้ใช้ไม่สำเร็จ",
  "inbox.searchEmpty": "ไม่พบผู้ใช้ที่ค้นหา",
  "inbox.searchEmptyHint": "ตรวจสอบตัวสะกดของ Foodfan ID แล้วลองใหม่อีกครั้ง",
  "profile.foodfanIdHint": "ใช้ตัวอักษรภาษาอังกฤษ (a-z) และตัวเลข (0-9) ความยาว {min}–{max} ตัวอักษร (ไม่ต้องใส่ @) เปลี่ยนได้ทุก 30 วัน",
  "profile.foodfanIdLocked": "คุณสามารถเปลี่ยน Foodfan ID ได้อีกครั้งในวันที่",
  "profile.daysRemaining": "วัน",
  "profile.bioLabel": "แนะนำตัว (Bio)",
  "profile.bioPlaceholder": "เล่าเกี่ยวกับตัวคุณหรือเมนูโปรดสั้น ๆ...",
  "profile.socialLinksLabel": "ลิงก์โซเชียลมีเดีย (ไม่บังคับ)",
  "profile.photosLabel": "รูปภาพโปรไฟล์เพิ่มเติม",
  "profile.addPhotoBtn": "เพิ่มรูปภาพ",
  "profile.photosEmptyHint": "เพิ่มรูปภาพได้สูงสุด 4 รูป เพื่อแสดงบนหน้าโปรไฟล์สาธารณะของคุณ",
  "profile.photosMaxError": "เพิ่มรูปภาพได้สูงสุด 4 รูป",
  "profile.photoTypeError": "รองรับเฉพาะไฟล์รูปภาพ JPG, PNG, WEBP หรือ GIF เท่านั้น",
  "publicProfile.backHome": "หน้าหลัก",
  "publicProfile.editProfile": "แก้ไขโปรไฟล์",
  "publicProfile.sendMessage": "ส่งข้อความ",
  "publicProfile.photosTitle": "รูปภาพ",
  "chat.read": "อ่านแล้ว",

  // Filter Panel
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
  "filter.snackLabel": "หมวดหมู่ (จริงจัง/ของว่าง)",
  "filter.snackAll": "ทั้งหมด",
  "filter.snackMain": "จริงจัง",
  "filter.snackOnly": "ของว่าง",

  "filter.dessertLabel": "ประเภทอาหาร (คาว/หวาน)",
  "filter.dessertAll": "ทั้งหมด",
  "filter.dessertSavory": "ของคาว",
  "filter.dessertOnly": "ของหวาน",

  "filter.noodleLabel": "ก๋วยเตี๋ยว",
  "filter.noodleAll": "ทั้งหมด",
  "filter.noodleYes": "กินเส้น",
  "filter.noodleNo": "ไม่กินเส้น",

  "filter.spicyLabel": "ระดับความเผ็ด",
  "filter.spicyAll": "ทั้งหมด",
  "filter.spicyYes": "เผ็ด",
  "filter.spicyNo": "ไม่เผ็ด",

  "filter.speedLabel": "ความเร็วในการเสิร์ฟ",
  "filter.speedAll": "ทั้งหมด",
  "filter.speedFast": "จานด่วน (ได้เร็ว)",
  "filter.speedSlow": "รอได้ ไม่รีบ",

  "filter.typeLabel": "รูปแบบการทาน",
  "filter.typeAll": "ทั้งหมด",
  "filter.typeSingle": "อาหารจานเดียว",
  "filter.typeShared": "กินเป็นกับข้าว (แชร์กัน)",

  "filter.cleanLabel": "อาหารคลีน",
  "filter.cleanAll": "ทั้งหมด",
  "filter.cleanYes": "คลีน",
  "filter.cleanNo": "ไม่คลีน",

  "filter.vegetarianLabel": "อาหารมังสวิรัติ",
  "filter.vegAll": "ทั้งหมด",
  "filter.vegYes": "มังสวิรัติ",
  "filter.vegNo": "ไม่มังสวิรัติ",

  "filter.veganLabel": "วีแกน",
  "filter.veganAll": "ทั้งหมด",
  "filter.veganYes": "วีแกน",
  "filter.veganNo": "ไม่วีแกน",

  "filter.veganJLabel": "อาหารเจ",
  "filter.veganJTooltipHint": "(ไม่ใส่ผักฉุน 5 อย่าง)",
  "filter.veganJTooltipTitle": "ผักฉุน 5 อย่าง:",
  "filter.veganJItem1": "• กระเทียม",
  "filter.veganJItem2": "• หอมทุกชนิด",
  "filter.veganJItem3": "• หลักเกียว (กระเทียมรูปร่างคล้ายต้นหอม)",
  "filter.veganJItem4": "• กุยช่าย",
  "filter.veganJItem5": "• ยาสูบ",
  "filter.veganJAll": "ทั้งหมด",
  "filter.veganJYes": "เจ",
  "filter.veganJNo": "ไม่เจ",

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
  "wheel.noMatchesTitle": "ไม่พบเมนู",
  "wheel.noMatchesDesc": "กรุณาปรับตัวกรองและลองใหม่อีกครั้ง",

  // Result banner
  "result.yourPick": "ปิ๊งป่อง!",
  "result.spinOk": "ตกลง",
  "result.buffet": "บุฟเฟ่ต์",
  "result.close": "ปิดผลลัพธ์",
  "result.categoryLabel": "หมวดหมู่: ",
  "result.nearMe": "ใกล้ฉัน",
  "result.findNearMe": 'หาร้าน "{menu}" ใกล้ฉัน',
  "result.spicyTag": "เผ็ด",
  "result.fastTag": "จานด่วน",
  "result.singleDishTag": "จานเดียว",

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
  "marquee.empty1": "ยังไม่มีคนใจดี...",
  "marquee.empty2": "มาเป็นคนแรกสิ ❤️",
  "marquee.empty3": "หมุนวงล้อรอได้เลย!",
  "marquee.loading": "โหลดข้อมูล...",

  // Top Spenders
  "topSpenders.title": "ผู้สนับสนุนหลัก",

  // Spin History
  "spinHistory.title": "ผลล่าสุด",
  "spinHistory.live": "สด",
  "spinHistory.got": "ได้",
  "spinHistory.justNow": "เมื่อกี้",
  "spinHistory.minutesAgo": "นาทีที่แล้ว",
  "spinHistory.hoursAgo": "ชั่วโมงที่แล้ว",
  "spinHistory.you": "คุณ (You)",
  "spinHistory.noHistory": "ยังไม่มีประวัติการสุ่ม",
  "spinHistory.anonymous": "ผู้สุ่มลึกลับ",


  // Hall of Fame
  "hallOfFame.title": "หอเกียรติยศ",
  "hallOfFame.search": "ค้นหาผู้สนับสนุน...",
  "hallOfFame.supporters": "ผู้สนับสนุน",
  "hallOfFame.total": "รวม",
  "hallOfFame.noResults": "ไม่พบผู้สนับสนุน",
  "hallOfFame.champion": "แชมป์",
  "hallOfFame.runnerUp": "อันดับ 2",
  "hallOfFame.thirdPlace": "อันดับ 3",
  "hallOfFame.top10": "10 อันดับแรก",
  "hallOfFame.searching": "กำลังค้นหาผู้สนับสนุน...",
  "hallOfFame.noSearchResults": "ไม่พบผู้สนับสนุนที่ค้นหา",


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

  // Donate
  "donate.anonymous": "ผู้สนับสนุน",
  "donate.toastSuccessTitle": "🎉 ขอบคุณมากครับ!",
  "donate.toastSuccessDesc": "ชำระเงินสำเร็จแล้ว",
  "donate.toastProfileError": "โหลดข้อมูลโปรไฟล์ไม่สำเร็จ",
  "donate.toastInvalidAmount": "กรุณาระบุจำนวนเงินที่ถูกต้อง",
  "donate.toastErrorTitle": "เกิดข้อผิดพลาด",
  "donate.toastErrorDesc": "ไม่สามารถเชื่อมต่อระบบชำระเงินได้",
  "donate.processing": "กำลังประมวลผลการชำระเงิน...",
  "donate.previewTitle": "ตรวจสอบความหล่อก่อนขึ้นจอ!",
  "donate.previewDesc": "ข้อมูลนี้จะปรากฏบน Hall of Fame และแบนเนอร์ขอบคุณของคุณ",
  "donate.displayName": "Display Name",
  "donate.unnamed": "ยังไม่ได้ตั้งชื่อ",
  "donate.previewNotice": "ชื่อและรูปภาพนี้จะโชว์ให้ทุกคนเห็นบนเว็บไซต์หลังจากคุณโดเนทสำเร็จ",
  "donate.useProfileBtn": "ใช้โปรไฟล์นี้ และไปหน้าชำระเงิน",
  "donate.editProfileBtn": "แก้ไขชื่อ/รูปภาพก่อน",
  "donate.paymentTitle": "โดเนทขึ้นจอ!",
  "donate.paymentDesc": "ระบุจำนวนเงินที่ต้องการสนับสนุน",
  "donate.customAmount": "ระบุเอง",
  "donate.enterAmount": "ระบุจำนวนเงิน (บาท)",
  "donate.amountPlaceholder": "เช่น 20",
  "donate.minAmount": "ขั้นต่ำ 10 บาท",
  "donate.redirecting": "กำลังไปยังหน้าชำระเงิน...",
  "donate.confirmBtn": "ยืนยันการโดเนท",

  // Celebration Banner
  "celebration.saveSuccessTitle": "📸 บันทึกภาพสำเร็จ!",
  "celebration.saveSuccessDesc": "ขอบคุณที่สนับสนุน Foodfan ครับ",
  "celebration.saveErrorTitle": "❌ เกิดข้อผิดพลาด",
  "celebration.saveErrorDesc": "ไม่สามารถบันทึกภาพได้ กรุณาลองใหม่อีกครั้ง",
  "celebration.thankYouTop": "ขอบพระคุณ",
  "celebration.thankYouBottom": "สำหรับการสนับสนุนเซิร์ฟเวอร์",
  "celebration.khun": "คุณ",
  "celebration.supported": "สนับสนุน",
  "celebration.pali": "มนาปทายี ลภเต มนาปํ",
  "celebration.translation": "ผู้ให้สิ่งที่ชอบใจ ย่อมได้สิ่งที่ชอบใจ",
  "celebration.savingImage": "กำลังบันทึกภาพ...",
  "celebration.saveImageBtn": "บันทึกภาพความทรงจำ",
  "celebration.backBtn": "กลับไปดูผลงาน",

  // Login
  "login.errorTitle": "❌ เข้าสู่ระบบไม่สำเร็จ",
  "login.errorDescDefault": "ลิงก์อาจหมดอายุ หรือเกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง",
  "login.toastEnterEmail": "กรุณากรอกอีเมล",
  "login.emailSentTitle": "✅ ส่งอีเมลสำเร็จ",
  "login.emailSentDesc": "กรุณาตรวจสอบกล่องจดหมายของคุณเพื่อเข้าสู่ระบบ",
  "login.formTitle": "เข้าสู่ระบบ Foodfan",
  "login.formDesc": "หมุนวงล้อสุ่มของกินอร่อยๆ และบันทึกร้านโปรดของคุณ",
  "login.googleBtn": "ดำเนินการต่อด้วย Google",
  "login.orEmail": "หรือใช้อีเมล",
  "login.emailLabel": "ระบุอีเมลของคุณ",
  "login.magicLinkBtn": "เข้าสู่ระบบผ่านลิงก์อีเมล",
  "login.policyPreText": "การเข้าสู่ระบบแสดงว่าคุณยอมรับ",
  "login.policyLink": "นโยบายความเป็นส่วนตัว",
  "login.policyPostText": "ของเรา",

  // Profile Setup
  "profile.fileTooLarge": "ไฟล์ใหญ่เกินไป",
  "profile.fileSizeLimit": "กรุณาเลือกรูปขนาดไม่เกิน 5MB",
  "profile.cropError": "เกิดข้อผิดพลาดในการตัดรูป",
  "profile.nameRequired": "กรุณากรอกชื่อของคุณ",
  "profile.uploadError": "อัปโหลดรูปไม่สำเร็จ",
  "profile.saveSuccessTitle": "🎉 สำเร็จ!",
  "profile.saveSuccessDesc": "ตั้งค่าโปรไฟล์ของคุณสำเร็จแล้ว",
  "profile.saveErrorTitle": "❌ เกิดข้อผิดพลาด",
  "profile.saveErrorDesc": "ไม่สามารถบันทึกข้อมูลได้",
  "profile.preparing": "กำลังเตรียมข้อมูล...",
  "profile.backToDonate": "กลับไปหน้าโดเนท",
  "profile.cancel": "ยกเลิก",
  "profile.confirmCrop": "ยืนยันการตัดรูป",
  "profile.title": "ตั้งค่าโปรไฟล์",
  "profile.descDonate": "เตรียมความพร้อมก่อนนำชื่อขึ้นจอ Hall of Fame!",
  "profile.descNormal": "อีกขั้นตอนเดียว! บอกให้เพื่อนๆ รู้ว่าคุณคือใคร",
  "profile.chooseAvatar": "เลือกหรืออัปโหลดรูปประจำตัว",
  "profile.uploadNew": "อัปโหลดรูปใหม่",
  "profile.displayNameLabel": "ชื่อที่ใช้แสดง (Display Name)",
  "profile.namePlaceholder": "เช่น พี่ปิ๊กสายกิน",
  "profile.nameMaxLength": "สูงสุด 30 ตัวอักษร",
  "profile.saving": "กำลังบันทึก...",
  "profile.saveDonateBtn": "บันทึกข้อมูลแล้วไปเปย์กันเลย!",
  "profile.saveNormalBtn": "บันทึกและเริ่มหาของอร่อย!",

  // Wheel Categories
  "category.rice": "🍚 ข้าว",
  "category.noodle": "🍜 เส้น",
  "category.grill": "🍖 ปิ้งย่าง",
  "category.spicy": "🌶 เผ็ด",
  "category.soup": "🍲 ต้ม/แกง",
  "category.fast": "⚡ จานด่วน",
  "category.heavy": "🥓 จัดหนัก",
  "category.light": "🥗 เบาๆ",
  "category.buffet": "🍲 บุฟเฟ่ต์",
  "category.random": "🎲 สุ่ม",

  // Custom Wheel Input
  "customWheel.title": "สร้างวงล้อของคุณเอง",
  "customWheel.subtitle": "ใช้สุ่มชื่อเพื่อน, รางวัล, หรืออะไรก็ได้บนโลกนี้!",
  "customWheel.inputLabel": "รายการที่จะสุ่ม",
  "customWheel.placeholder": "เช่น กินอะไร? ไปเที่ยวไหนดี?",
  "customWheel.emptyList": "ยังไม่มีรายการ",
  "customWheel.emptyHint": "พิมพ์และกด + เพื่อเพิ่มตัวเลือก",

  // Default Custom Wheel Items
  "Crispy Pork Basil": "กะเพราหมูกรอบ",
  "Shabu": "ชาบู",
  "Papaya Salad": "ส้มตำ",
  "Pizza": "พิซซ่า",
  "Fried Rice": "ข้าวผัด",

  // Footer
  "footer.privacyPolicy": "นโยบายความเป็นส่วนตัว",
  "footer.cookieSettings": "ตั้งค่าคุกกี้",

  // Privacy Policy
  "privacy.title": "นโยบายความเป็นส่วนตัว (Privacy Policy)",
  "privacy.lastUpdated": "ปรับปรุงล่าสุด: 20 พฤษภาคม 2569",
  "privacy.intro": "เว็บไซต์ Foodfan ให้ความสำคัญกับความเป็นส่วนตัวของคุณ นโยบายนี้อธิบายถึงวิธีการที่เรารวบรวม ใช้ และปกป้องข้อมูลส่วนบุคคลของคุณ",
  "privacy.section1.title": "1. ข้อมูลที่เรารวบรวม",
  "privacy.section1.description": "เมื่อคุณเข้าใช้งานหรือล็อกอินเข้าสู่ระบบ เราอาจเก็บรวบรวมข้อมูลต่อไปนี้:",
  "privacy.section1.email": "อีเมล (Email Address)",
  "privacy.section1.emailDescription": "ใช้สำหรับการยืนยันตัวตนและการติดต่อที่จำเป็น",
  "privacy.section1.publicProfile": "ข้อมูลโปรไฟล์สาธารณะ (Public Profile)",
  "privacy.section1.publicProfileDescription": "เช่น ชื่อและรูปโปรไฟล์ที่เชื่อมโยงกับบัญชีผู้ใช้ของคุณ เพื่อแสดงผลในระบบ",
  "privacy.section1.technical": "ข้อมูลทางเทคนิค (Technical Information)",
  "privacy.section1.technicalDescription": "เช่น คุกกี้ (Cookies), ข้อมูลอุปกรณ์ และ IP Address เพื่อการทำงานพื้นฐานของเว็บไซต์",
  "privacy.section2.title": "2. การนำข้อมูลไปใช้",
  "privacy.section2.description": "เราใช้ข้อมูลของคุณเพื่อวัตถุประสงค์ต่อไปนี้:",
  "privacy.section2.account": "การจัดการบัญชี",
  "privacy.section2.accountDescription": "เพื่อให้บริการระบบสมาชิกและการล็อกอินอย่างถูกต้อง",
  "privacy.section2.personalization": "การปรับแต่งประสบการณ์ (Personalization)",
  "privacy.section2.personalizationDescription": "เพื่อบันทึกประวัติการใช้งานและการตั้งค่าส่วนตัวของคุณ",
  "privacy.section2.security": "ความปลอดภัย (Security)",
  "privacy.section2.securityDescription": "เพื่อป้องกันการใช้งานที่ไม่ถูกต้องและรักษาความปลอดภัยของระบบ",
  "privacy.section2.noSale": "เราไม่มีนโยบายนำข้อมูลส่วนบุคคลของคุณไปขายหรือส่งต่อให้บุคคลที่สามเพื่อการโฆษณาเด็ดขาด",
  "privacy.section3.title": "3. การใช้คุกกี้ (Cookies)",
  "privacy.section3.description": "เว็บไซต์เรามีการใช้คุกกี้เพื่อจดจำการเข้าสู่ระบบและติดตามสถิติการใช้งานพื้นฐาน คุณสามารถตั้งค่าปฏิเสธคุกกี้ได้ในการตั้งค่าเบราว์เซอร์ของคุณ",
  "privacy.section4.title": "4. การรักษาความปลอดภัยของข้อมูล",
  "privacy.section4.description": "เราใช้มาตรการรักษาความปลอดภัยตามมาตรฐานสากลเพื่อปกป้องข้อมูลส่วนบุคคลของคุณจากการเข้าถึงโดยไม่ได้รับอนุญาต",
  "privacy.section5.title": "5. สิทธิของคุณ (Data Subject Rights)",
  "privacy.section5.description": "ตามพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล (PDPA) คุณมีสิทธิดังต่อไปนี้:",
  "privacy.section5.access": "สิทธิในการขอเข้าถึงและรับสำเนาข้อมูลส่วนบุคคลของคุณ",
  "privacy.section5.correct": "สิทธิในการขอแก้ไขข้อมูลให้ถูกต้องและเป็นปัจจุบัน",
  "privacy.section5.delete": "สิทธิในการขอลบหรือระงับการใช้ข้อมูล (Account Deletion)",
  "privacy.section6.title": "6. การติดต่อเรา",
  "privacy.section6.description": "หากคุณมีข้อสงสัยเกี่ยวกับนโยบายความเป็นส่วนตัวนี้ สามารถติดต่อเราได้ผ่านช่องทางที่ระบุไว้ในเว็บไซต์",
  "privacy.backHome": "กลับหน้าหลัก",


  // Cookie Banner
  "cookie.bannerText": "เราใช้คุกกี้เพื่อให้เว็บไซต์ทำงานได้ และปรับปรุงประสบการณ์ของคุณ",
  "cookie.settings": "ตั้งค่าคุกกี้",
  "cookie.privacyPolicy": "นโยบายความเป็นส่วนตัว",
  "cookie.rejectAll": "ปฏิเสธทั้งหมด",
  "cookie.acceptAll": "ยอมรับทั้งหมด",

  // Cookie Settings Modal
  "cookieModal.title": "ตั้งค่าคุกกี้",
  "cookieModal.description": "เลือกประเภทของคุกกี้ที่คุณอนุญาตให้เราใช้งาน \"ปฏิเสธทั้งหมด\" จะคงไว้เฉพาะคุกกี้ที่จำเป็นต่อระบบเท่านั้น",
  "cookieModal.essentialTitle": "คุกกี้ที่จำเป็น (Essential)",
  "cookieModal.essentialDesc": "คุกกี้พื้นฐานที่ขาดไม่ได้ เพื่อให้ระบบ Login และระบบความปลอดภัย (Security/CSRF) ทำงานได้ปกติ",
  "cookieModal.functionalTitle": "คุกกี้เพื่อการทำงาน (Functional)",
  "cookieModal.functionalDesc": "ช่วยให้เราจดจำตัวเลือกการกรองอาหาร (Filters) และการตั้งค่าหน้าจอ เพื่อความสะดวกในการใช้งานครั้งถัดไป",
  "cookieModal.analyticsTitle": "คุกกี้เพื่อการวิเคราะห์ (Analytics)",
  "cookieModal.analyticsDesc": "ช่วยให้เราเข้าใจการใช้งานเว็บไซต์ เช่น สถิติการสุ่มเมนู เพื่อนำไปพัฒนา FoodWheel ให้ดียิ่งขึ้น",
  "cookieModal.cancel": "ยกเลิก",
  "cookieModal.save": "บันทึกการตั้งค่า",

  // Friend Search
  "friendSearch.title": "ค้นหาเพื่อน",
  "friendSearch.searchByName": "ค้นหาด้วยชื่อ",
  "friendSearch.searchById": "ค้นหาด้วย ID",
  "friendSearch.searchByFoodfanIdAria": "ค้นหาด้วย Foodfan ID",
  "friendSearch.idPlaceholder": "กรอก Foodfan ID เช่น boyza123",
  "friendSearch.namePlaceholder": "กรอกชื่อที่ต้องการค้นหา...",
  "friendSearch.searchButton": "ค้นหา",
  "friendSearch.searchingByIdLabel": "ค้นหาด้วย ID:",
  "friendSearch.searchingByNameLabel": "ค้นหาด้วยชื่อ:",
  "friendSearch.emptyPromptTitle": "ค้นหาเพื่อนเพื่อเริ่มแชท",
  "friendSearch.emptyPromptHint": "เลือกค้นหาด้วยชื่อหรือ Foodfan ID ด้านบน แล้วกดปุ่มค้นหา",
};