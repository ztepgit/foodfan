// src/app/profile/[foodfanId]/page.tsx
import { notFound } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getPublicProfileByFoodfanId } from "@/src/app/actions/public-profile";
import { PublicProfileView } from "@/src/components/profile/public-profile-view";

interface PublicProfilePageProps {
  params: Promise<{ foodfanId: string }>;
}

export default async function PublicProfilePage({
  params,
}: PublicProfilePageProps) {
  const { foodfanId: rawParam } = await params;

  let decodedParam = rawParam;
  try {
    decodedParam = decodeURIComponent(rawParam);
  } catch {
    notFound();
  }

  const profile = await getPublicProfileByFoodfanId(decodedParam);
  if (!profile) {
    notFound();
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll() {
          // Server Component อ่าน Session อย่างเดียว
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isOwner = Boolean(user && user.id === profile.userId);

  return (
    <PublicProfileView
      profile={profile}
      isOwner={isOwner}
      isAuthenticated={Boolean(user)}
    />
  );
}