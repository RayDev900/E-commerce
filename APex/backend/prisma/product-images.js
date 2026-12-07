/**
 * Catálogo de fotos por SKU.
 *
 * seed.products.js las usa como URL remota (para que la tienda funcione apenas
 * se hace el seed) y seed.images.js las descarga a uploads/products/ para que
 * las imágenes se sirvan localmente y no dependan de Unsplash en runtime.
 *
 * Para cambiar una foto, basta con reemplazar el photo id de aquí.
 */
export const PRODUCT_IMAGE_IDS = {
  // Catálogo original
  "ASUS-Z13-16-512": "photo-1496181133206-80ce9b88a853",
  "MSI-GF63-16-1TB": "photo-1593642632823-8f785ba67e45",
  "DELL-XPS-32-1TB": "photo-1531297484001-80022131f5a1",
  "ASUS-ROG-STRIX-32-2TB": "photo-1593640408182-31c70c8268f5",
  "MSI-MAG-32-1TB": "photo-1625842268584-8f3296236761",
  "GIGABYTE-RTX4070-12G": "photo-1547082299-de196ea013d6",
  "CORSAIR-VENGEANCE-32GB": "photo-1587202372775-e229f172b9d7",
  "SAMSUNG-990PRO-2TB": "photo-1591799264318-7e6ef8ddb7ea",
  "WD-BLACK-4TB": "photo-1550009158-9ebf69173e03",
  "LOGITECH-G502": "photo-1527814050087-3793815479db",
  "RAZER-BLACKWIDOW": "photo-1511467687858-23d96c32e4ae",
  "LG-27GN950": "photo-1527443224154-c4a3942d3acf",

  // Productos destacados ( ahora también en la BD )
  "TITAN-OBSIDIAN-X": "photo-1587831990711-23ca6441447b",
  "RTX-4090-24GB": "photo-1587202372634-32705e3bf49c",
  "RYZEN-7-7800X3D": "photo-1555617981-dac3880eac6e",
  "MONITOR-OLED-240": "photo-1543512214-318c7553f230",
};

/** Imagen genérica para SKU nuevos que aún no tengan foto asignada. */
export const FALLBACK_IMAGE_ID = "photo-1518770660439-4636190af475";

export function unsplashUrl(photoId, { width = 900, quality = 80 } = {}) {
  return `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=${width}&q=${quality}`;
}
