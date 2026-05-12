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
            },
        }
    )

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    const name = formData.get('name')?.toString().trim() || ""
    const avatar_url = formData.get('avatar_url')?.toString() || ""

    if (!name || name.length > 30) {
        return { error: "ชื่อไม่ถูกต้อง" }
    }

    const { error } = await supabase
        .from('users')
        .update({
            name,
            avatar_url: avatar_url || null,
            updated_at: new Date().toISOString()
        })
        .eq('id', user.id)

    if (error) return { error: error.message }

    revalidatePath('/')
    return { success: true }
}