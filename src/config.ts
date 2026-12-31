// Bu iki değer herkese açıktır (gizli anahtar değildir). `npm run dev` yerel test sunucusunu kullanır.
const live = import.meta.env.PROD;
export const CONFIG = {
  supabaseUrl: (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? (live ? "https://osflxhkjvyzqvxnypvfk.supabase.co" : ""),
  supabaseKey: (import.meta.env.VITE_SUPABASE_KEY as string | undefined) ?? (live ? "sb_publishable_GsgX3l_x-kx7Wtd6I2KqoQ_z8I-0t4Q" : ""),
};
