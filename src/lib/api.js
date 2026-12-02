import { supabase } from "./supabase.js";
import { MOCK, BUCKET } from "./config.js";

/* Camada de dados única para o site e para a gestão.
   Em modo de demonstração (sem Supabase configurado) tudo funciona em memória. */

const IMG_COLS = "id,category_id,path,thumb_path,width,height,sort,featured,legacy_path,created_at";

function check({ data, error }) {
  if (error) throw new Error(translateError(error.message));
  return data;
}

function translateError(msg = "") {
  if (/Invalid login credentials/i.test(msg)) return "Email ou palavra-passe incorretos.";
  if (/rating/i.test(msg) && /check/i.test(msg)) return "A nota tem de estar entre 1 e 5 estrelas.";
  if (/violates check constraint.*name/i.test(msg)) return "O nome tem de ter entre 2 e 80 caracteres.";
  if (/violates check constraint.*comment/i.test(msg)) return "O comentário tem de ter entre 3 e 2000 caracteres.";
  if (/duplicate key.*slug/i.test(msg)) return "Já existe uma categoria com esse nome nesta secção.";
  if (/row-level security/i.test(msg)) return "Sem permissão. Volte a entrar na gestão.";
  if (/Failed to fetch|NetworkError/i.test(msg)) return "Sem ligação à internet. Verifique a rede e tente outra vez.";
  return msg;
}

/* ── LEITURA PÚBLICA ─────────────────────────────────────────────── */
let catalogPromise = null;

export function getCatalog({ fresh = false } = {}) {
  if (!catalogPromise || fresh) catalogPromise = (MOCK ? mock.catalog() : realCatalog()).catch(e => { catalogPromise = null; throw e; });
  return catalogPromise;
}

async function realCatalog() {
  const [cats, imgs] = await Promise.all([
    supabase.from("categories").select("*").order("sort").then(check),
    supabase.from("images").select(IMG_COLS).order("sort").order("created_at").then(check),
  ]);
  return buildCatalog(cats, imgs);
}

export function buildCatalog(cats, imgs) {
  const byCat = new Map(cats.map(c => [c.id, []]));
  for (const im of imgs) byCat.get(im.category_id)?.push(im);
  const categories = cats.map(c => {
    const images = byCat.get(c.id) || [];
    const cover = images.find(i => i.id === c.cover_image_id) || images[0] || null;
    return { ...c, images, cover };
  });
  const featured = imgs.filter(i => i.featured && byCat.has(i.category_id));
  return { categories, featured };
}

export async function getReviews() {
  if (MOCK) return mock.reviews();
  return supabase.from("reviews").select("*").order("created_at", { ascending: false }).then(check);
}

export async function addReview({ name, rating, comment }) {
  const row = { name: name.trim(), rating, comment: comment.trim() };
  if (MOCK) return mock.addReview(row);
  return supabase.from("reviews").insert(row).then(check);
}

/* ── GESTÃO ──────────────────────────────────────────────────────── */
export async function getSession() {
  if (MOCK) return mock.session;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export function onAuthChange(cb) {
  if (MOCK) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_e, s) => cb(s));
  return () => data.subscription.unsubscribe();
}

export async function signIn(email, password) {
  if (MOCK) { mock.session = { user: { email } }; return mock.session; }
  const data = check(await supabase.auth.signInWithPassword({ email: email.trim(), password }));
  return data.session;
}

export async function signOut() {
  if (MOCK) { mock.session = null; return; }
  await supabase.auth.signOut();
}

export async function checkIsAdmin() {
  if (MOCK) return true;
  const data = check(await supabase.rpc("is_admin"));
  return data === true;
}

export async function replyReview(id, reply) {
  const patch = { reply: reply.trim() || null, replied_at: reply.trim() ? new Date().toISOString() : null };
  if (MOCK) return mock.patch("reviews", id, patch);
  return supabase.from("reviews").update(patch).eq("id", id).then(check);
}

export async function deleteReview(id) {
  if (MOCK) return mock.remove("reviews", id);
  return supabase.from("reviews").delete().eq("id", id).then(check);
}

export async function saveCategory(cat) {
  const row = { section: cat.section, slug: cat.slug, name: cat.name.trim(), visible: cat.visible ?? true, sort: cat.sort ?? 0, cover_image_id: cat.cover_image_id ?? null };
  if (MOCK) return cat.id ? mock.patch("categories", cat.id, row) : mock.insert("categories", row);
  if (cat.id) return supabase.from("categories").update(row).eq("id", cat.id).select().single().then(check);
  return supabase.from("categories").insert(row).select().single().then(check);
}

export async function patchCategory(id, patch) {
  if (MOCK) return mock.patch("categories", id, patch);
  return supabase.from("categories").update(patch).eq("id", id).then(check);
}

export async function deleteCategory(cat) {
  await removeFiles(cat.images.flatMap(i => [i.path, i.thumb_path]));
  if (MOCK) return mock.remove("categories", cat.id);
  return supabase.from("categories").delete().eq("id", cat.id).then(check);
}

/** Envia uma imagem já processada ({ full, thumb, width, height }) para uma categoria. */
export async function uploadImage(category, processed, { sort = 0, legacyPath = null, featured = false } = {}) {
  const id = crypto.randomUUID();
  const base = `${category.section}/${category.slug}/${id}`;
  const ext = processed.ext || "webp", type = processed.type || "image/webp";
  const path = `${base}.${ext}`, thumb_path = `${base}-mini.${ext}`;
  if (MOCK) {
    return mock.insert("images", { id, category_id: category.id, path: URL.createObjectURL(processed.full), thumb_path: URL.createObjectURL(processed.thumb), width: processed.width, height: processed.height, sort, featured, legacy_path: legacyPath });
  }
  const opts = { contentType: type, cacheControl: "31536000", upsert: false };
  check(await supabase.storage.from(BUCKET).upload(path, processed.full, opts));
  try {
    check(await supabase.storage.from(BUCKET).upload(thumb_path, processed.thumb, opts));
    return await supabase.from("images").insert({ id, category_id: category.id, path, thumb_path, width: processed.width, height: processed.height, sort, featured, legacy_path: legacyPath }).select(IMG_COLS).single().then(check);
  } catch (e) {
    await removeFiles([path, thumb_path]);
    throw e;
  }
}

export async function patchImage(id, patch) {
  if (MOCK) return mock.patch("images", id, patch);
  return supabase.from("images").update(patch).eq("id", id).then(check);
}

export async function deleteImage(img) {
  if (MOCK) mock.remove("images", img.id);
  else check(await supabase.from("images").delete().eq("id", img.id));
  await removeFiles([img.path, img.thumb_path]);
}

/** Grava a nova ordem: lista de { id, sort }. */
export async function saveOrder(table, rows) {
  if (MOCK) { rows.forEach(r => mock.patch(table, r.id, { sort: r.sort })); return; }
  const results = await Promise.all(rows.map(r => supabase.from(table).update({ sort: r.sort }).eq("id", r.id)));
  results.forEach(check);
}

export async function existingLegacyPaths() {
  if (MOCK) return new Set(mock.db.images.map(i => i.legacy_path).filter(Boolean));
  const rows = check(await supabase.from("images").select("legacy_path").not("legacy_path", "is", null));
  return new Set(rows.map(r => r.legacy_path));
}

async function removeFiles(paths) {
  const real = paths.filter(p => p && !p.startsWith("legacy:") && !p.startsWith("blob:"));
  if (!real.length || MOCK) return;
  const { error } = await supabase.storage.from(BUCKET).remove(real);
  if (error) console.warn("Ficheiros não apagados do armazenamento:", error.message);
}

/* ── MODO DE DEMONSTRAÇÃO ────────────────────────────────────────── */
const mock = {
  session: null,
  db: null,
  async load() {
    if (this.db) return this.db;
    const manifest = (await import("../admin/legacy-manifest.json")).default;
    const categories = [], images = [];
    manifest.forEach((c, ci) => {
      const id = `cat-${c.section}-${c.slug}`;
      categories.push({ id, section: c.section, slug: c.slug, name: c.name, sort: ci, visible: true, cover_image_id: null });
      c.files.forEach((f, i) => images.push({ id: `img-${f}`, category_id: id, path: "legacy:" + f, thumb_path: "legacy:" + f, sort: i, featured: i === 1 && ci % 2 === 0, legacy_path: null, width: null, height: null }));
    });
    const reviews = [
      { id: "r1", name: "Ana Rodrigues", rating: 5, comment: "Encomendei os marcadores para o batizado da minha filha e ficaram perfeitos. Chegaram a tempo e muito bem embalados.", reply: "Obrigado Ana! Foi um gosto fazer parte do dia.", created_at: "2026-10-12T10:00:00Z" },
      { id: "r2", name: "Joaquim Ferreira", rating: 5, comment: "Troféus para o torneio do clube, todos com o nome dos miúdos. Recomendo.", reply: null, created_at: "2026-09-03T10:00:00Z" },
      { id: "r3", name: "Sofia M.", rating: 4, comment: "Os brincos em resina são lindos, só demoraram um pouco mais do que esperava.", reply: null, created_at: "2026-07-21T10:00:00Z" },
    ];
    this.db = { categories, images, reviews };
    return this.db;
  },
  async catalog() { const db = await this.load(); return buildCatalog([...db.categories].sort((a, b) => a.sort - b.sort), [...db.images].sort((a, b) => a.sort - b.sort)); },
  async reviews() { const db = await this.load(); return [...db.reviews].sort((a, b) => b.created_at.localeCompare(a.created_at)); },
  async addReview(r) { const db = await this.load(); db.reviews.push({ ...r, id: crypto.randomUUID(), reply: null, created_at: new Date().toISOString() }); },
  insert(t, row) { const r = { id: crypto.randomUUID(), created_at: new Date().toISOString(), ...row }; this.db[t].push(r); return r; },
  patch(t, id, p) { const r = this.db[t].find(x => x.id === id); Object.assign(r, p); if (t === "categories" && p.slug) r.slug = p.slug; return r; },
  remove(t, id) { this.db[t] = this.db[t].filter(x => x.id !== id); if (t === "categories") this.db.images = this.db.images.filter(i => i.category_id !== id); },
};
