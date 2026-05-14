// src/lib/sound-manager.ts
"use client";

class SoundManager {
    private sounds: Map<string, HTMLAudioElement> = new Map();

    preload(key: string, src: string) {
        if (typeof window === "undefined") return;

        if (!this.sounds.has(key)) {
            const audio = new Audio(src);
            audio.volume = 0.8; // ตั้งระดับเสียงที่ 80% ตาม Requirement
            audio.preload = "auto";
            this.sounds.set(key, audio);
        }
    }

    play(key: string) {
        if (typeof window === "undefined") return;

        let audio = this.sounds.get(key);

        // 🌟 Auto create ถ้ายังไม่ preload (แก้ปัญหา Race condition บน Safari/Mobile)
        if (!audio) {
            const soundMap: Record<string, string> = {
                dingdong: "/sounds/dingdong.mp3",
                goodResult: "/sounds/good-result.mp3",
                // สามารถเพิ่ม mapping เสียงอื่นๆ ในอนาคตได้ที่นี่
            };

            const src = soundMap[key];

            if (!src) return;

            audio = new Audio(src);
            audio.volume = 0.8;
            audio.preload = "auto";

            this.sounds.set(key, audio);
        }

        try {
            // ใช้ cloneNode เพื่อให้สามารถเล่นเสียงซ้อนกันได้ และไม่เกิดอาการเสียงค้าง
            const clone = audio.cloneNode(true) as HTMLAudioElement;
            clone.volume = audio.volume;

            clone.play().catch(() => {
                // Fail silently ถ้า Browser บล็อก Autoplay
            });
         
            // Haptic feedback สำหรับ Mobile
            if (typeof navigator !== "undefined" && navigator.vibrate) {
                navigator.vibrate(100);
            }

        } catch (error) {
            // Fail silently
        }
    }
}

// Export เป็น Singleton เพื่อใช้ตัวเดียวกันทั้งแอป
export const soundManager = new SoundManager();