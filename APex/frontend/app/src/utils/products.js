/* Utilidades de productos compartidas (sin dependencias de React).
   Las usan ProductosSection, CatalogoPage, ProductoDetallePage, el perfil y FavoritesContext. */

const API_URL = import.meta.env.VITE_API_URL ?? "";

/** Origen del backend (VITE_API_URL sin el sufijo /api) */
export const API_ORIGIN = API_URL.replace(/\/api\/?$/, "");

/**
 * Convierte una URL de imagen guardada en la DB en una URL absoluta usable por <img>.
 * - http(s)://, //, data: y blob: se dejan tal cual
 * - /uploads/... (u otras rutas relativas) se resuelven contra el origen del backend
 */
export function resolveImageUrl(url) {
  if (!url) return null;
  const s = String(url).trim();
  if (!s) return null;
  if (/^(https?:)?\/\//i.test(s) || s.startsWith("data:") || s.startsWith("blob:")) return s;
  if (s.startsWith("/")) return `${API_ORIGIN}${s}`;
  return s;
}

/* ------------------------------------------------------------------ */
/*  Normalización de datos de la API                                   */
/*                                                                     */
/*  `normalize` es el ÚNICO lugar que conoce la forma de tus productos.*/
/*  Si tus campos se llaman distinto, ajústalo aquí.                   */
/* ------------------------------------------------------------------ */

function parseSpecs(raw) {
  let specs = raw;
  if (typeof specs === "string") {
    try {
      specs = JSON.parse(specs);
    } catch {
      return [];
    }
  }
  if (Array.isArray(specs)) {
    return specs
      .map((s) => [s.key ?? s.name ?? s.label, s.value])
      .filter(([k, v]) => k && v != null);
  }
  if (specs && typeof specs === "object") return Object.entries(specs).filter(([, v]) => v != null && v !== "");
  return [];
}

export function normalize(p) {
  const old = p.comparePrice ?? p.compare_price ?? p.old_price ?? p.original_price ?? null;
  const img = p.image ?? p.image_url ?? p.images?.[0]?.url ?? p.images?.[0] ?? null;
  return {
    id: p.id,
    slug: p.slug ?? String(p.id),
    name: p.name ?? p.title ?? "Producto",
    price: Number(p.price) || 0,
    oldPrice: old != null ? Number(old) : null,
    stock:
      p.stock ??
      p.quantity ??
      (p.inventory
        ? Math.max(0, Number(p.inventory.quantity ?? 0) - Number(p.inventory.reserved ?? 0))
        : null),
    image: resolveImageUrl(typeof img === "string" ? img : null),
    categoryId: p.category_id ?? p.category?.id ?? null,
    categorySlug: p.category_slug ?? p.category?.slug ?? null,
    categoryName:
      p.category_name ?? p.category?.name ?? (typeof p.category === "string" ? p.category : null),
    specs: parseSpecs(p.specs),
  };
}

export const toList = (data) =>
  (Array.isArray(data) ? data : data?.products ?? data?.data ?? []).map(normalize);

/* ------------------------------------------------------------------ */
/*  Utilidades                                                         */
/* ------------------------------------------------------------------ */

export const fmt = (n) => new Intl.NumberFormat("es-DO").format(n);

// Cada categoría toma un color de la paleta (estable según su id o nombre)
const TONES = [
  "var(--color-primary, #2563eb)",
  "var(--color-accent, #f97316)",
  "var(--color-tech, #22d3ee)",
  "var(--color-gaming, #7c3aed)",
  "var(--color-sale, #e11d48)",
  "var(--color-eco, #10b981)",
];
export const toneFor = (key) => {
  const s = String(key ?? "x");
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return TONES[h % TONES.length];
};