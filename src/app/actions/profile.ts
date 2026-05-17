// src/app/actions/profile.ts
"use server"

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'

export async function updateProfile(formData: FormData) {
    const cookieStore = await cookies()
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() { return cookieStore.getAll() },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        cookieStore.set(name, value, options)
                    })
                },
            }
        }
    )

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    const name = formData.get('name')?.toString().trim() || ""
    const avatar_url = formData.get('avatar_url')?.toString() || ""

    // 🛡️ ระบบ Validate ชื่อ (ดีมากครับที่ทำไว้)
    if (!name || name.length > 30) {
        return { error: "ชื่อไม่ถูกต้อง" }
    }

    const { error } = await supabase
        .from('users')
        .update({
            name,
            avatar_url: avatar_url || null,
            is_profile_customized: true, // 🔒 [ผสานจากโค้ดของผม] ล็อค Profile ทันที! ป้องกัน Google ทับ
            updated_at: new Date().toISOString()
        })
        .eq('id', user.id)

    if (error) return { error: error.message }

    // 🌟 [ผสานจากโค้ดของผม] เติม 'layout' เข้าไป เพื่อให้ Avatar บน Header ของเว็บอัปเดตทันที
    revalidatePath('/', 'layout')

    return { success: true }
}