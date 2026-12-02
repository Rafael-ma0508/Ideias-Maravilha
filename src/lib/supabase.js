import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, SUPABASE_ANON_KEY, MOCK, BUCKET } from "./config.js";

export const supabase = MOCK ? null : createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true },
});

/** URL pública de um ficheiro do bucket (ou da pasta antiga, em modo de demonstração). */
export function imageUrl(path) {
  if (!path) return "";
  if (path.startsWith("legacy:")) return "/legacy/" + path.slice(7);
  if (path.startsWith("blob:")) return path;
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`;
}
