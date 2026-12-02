export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "";
// Chave pública "anon"/"publishable": pode estar no site. NUNCA colocar aqui a chave service_role/secret.
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "";
export const MOCK = import.meta.env.VITE_MOCK === "1" || !SUPABASE_URL;
export const BUCKET = "gallery";

export const SECTIONS = {
  madeira: {
    id: "madeira",
    name: "Madeira",
    who: "Marco",
    blurb: "Cortado e gravado a laser em madeira e acrílico: nomes, datas, frases e desenhos à medida.",
    contacts: [
      { kind: "Telefone", label: "+351 916 943 697", href: "tel:+351916943697" },
      { kind: "Facebook", label: "Ideias Maravilha", href: "https://www.facebook.com/IdeiasMaravilha" },
      { kind: "Instagram", label: "@marcomaravilh", href: "https://instagram.com/marcomaravilh" },
    ],
  },
  epoxi: {
    id: "epoxi",
    name: "Epóxi",
    who: "Gi",
    blurb: "Peças em resina epóxi feitas uma a uma: joias, recordações de bebé, porta-chaves e presentes.",
    contacts: [
      { kind: "Telefone", label: "+351 916 943 697", href: "tel:+351916943697" },
      { kind: "Facebook", label: "Epoxi by Gi", href: "https://www.facebook.com/share/1ABJTywnqe/" },
      { kind: "Instagram", label: "@epoxiebarbantebygi", href: "https://www.instagram.com/epoxiebarbantebygi" },
    ],
  },
};
