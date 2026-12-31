// Bu iki değer herkese açıktır (gizli anahtar değildir). Boşsa uygulama yerel test sunucusunu kullanır.
export const CONFIG = {
  supabaseUrl: (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? "",
  supabaseKey: (import.meta.env.VITE_SUPABASE_KEY as string | undefined) ?? "",
};
