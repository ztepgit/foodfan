import { createBrowserClient } from "@supabase/ssr";

export async function fetchSpinHistory(limit = 5) {
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const { data, error } = await supabase
    .from("spin_logs")
    .select(`
      id,
      created_at,
      menus (
        name,
        nation
      )
    `)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);

  return (data || []).map((row: any) => ({
    id: row.id,
    menuName: row.menus?.name || "Secret Menu",
    nation: row.menus?.nation || "all",
    timestamp: row.created_at,
  }));
}