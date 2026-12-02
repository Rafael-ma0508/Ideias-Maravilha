/* Prepara uma foto no telemóvel/computador antes do envio:
   converte HEIC, corrige a rotação, reduz o tamanho e cria a miniatura. */

const FULL_MAX = 1600;   // lado maior da foto grande
const THUMB_SHORT = 480; // lado menor da miniatura (grelhas quadradas nítidas em ecrãs retina)

export function isHeic(file) {
  return /image\/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name || "");
}

export async function processImage(file) {
  let blob = file;
  if (isHeic(file)) {
    const heic2any = (await import("heic2any")).default;
    const out = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.92 });
    blob = Array.isArray(out) ? out[0] : out;
  }
  const bmp = await decode(blob);
  const { width: w, height: h } = bmp;

  const fs = Math.min(1, FULL_MAX / Math.max(w, h));
  const full = await encode(bmp, Math.round(w * fs), Math.round(h * fs), 0.82);

  const ts = Math.min(1, THUMB_SHORT / Math.min(w, h));
  const thumb = await encode(bmp, Math.round(w * ts), Math.round(h * ts), 0.74, full.type);

  bmp.close?.();
  return {
    full: full.blob, thumb: thumb.blob,
    width: Math.round(w * fs), height: Math.round(h * fs),
    type: full.type, ext: full.type === "image/webp" ? "webp" : "jpg",
  };
}

async function decode(blob) {
  try {
    return await createImageBitmap(blob, { imageOrientation: "from-image" });
  } catch {
    // Alguns navegadores antigos: passar por um <img>
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } catch {
      throw new Error("Este ficheiro não é uma imagem que o navegador consiga abrir.");
    } finally { URL.revokeObjectURL(url); }
  }
}

async function encode(src, w, h, quality, forceType) {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, 0, 0, w, h);
  const toBlob = type => new Promise(r => canvas.toBlob(r, type, quality));
  let type = forceType || "image/webp";
  let blob = await toBlob(type);
  // O Safari antigo não gera WebP e devolve PNG: nesse caso usamos JPEG.
  if (!blob || blob.type !== type) { type = "image/jpeg"; blob = await toBlob(type); }
  canvas.width = canvas.height = 0;
  return { blob, type };
}
