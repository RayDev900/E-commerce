/**
 * Descarga una foto por producto y la guarda en uploads/products/ con nombre UUID.
 * Reemplaza TODAS las imágenes del producto (incluidos los placeholders
 * https://ejemplo.com/... del seed) por una única imagen principal local.
 *
 * Uso:  npm run seed:images
 *
 * Requisito: Node 18+ (fetch global). Si algún photo id falla, se conserva la
 * imagen que ya tenía el producto y se continúa con los demás.
 */
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { PrismaClient } from "@prisma/client";
import {
  PRODUCT_IMAGE_IDS,
  FALLBACK_IMAGE_ID,
  unsplashUrl,
} from "./product-images.js";

const prisma = new PrismaClient();
const UPLOAD_DIR = path.resolve(process.cwd(), "uploads", "products");

/* ------------------------------- firmas -------------------------------- */

const isJpeg = (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
const isPng = (b) =>
  b.length > 8 &&
  b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
  b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a;
const isWebp = (b) =>
  b.length > 12 &&
  b.subarray(0, 4).toString("ascii") === "RIFF" &&
  b.subarray(8, 12).toString("ascii") === "WEBP";

function extensionOf(buffer) {
  if (isJpeg(buffer)) return ".jpg";
  if (isPng(buffer)) return ".png";
  if (isWebp(buffer)) return ".webp";
  return null;
}

async function download(photoId) {
  const res = await fetch(unsplashUrl(photoId), {
    headers: { Accept: "image/jpeg,image/png,image/webp" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  const ext = extensionOf(buffer);
  if (!ext) throw new Error("la respuesta no es una imagen válida");
  return { buffer, ext };
}

/* -------------------------------- main --------------------------------- */

async function main() {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });

  const products = await prisma.product.findMany({
    select: { id: true, sku: true, name: true },
    orderBy: { sku: "asc" },
  });

  if (products.length === 0) {
    console.warn("No hay productos en la BD. Ejecuta primero: npm run seed:products");
    return;
  }

  let ok = 0;
  let skipped = 0;

  for (const product of products) {
    const photoId = PRODUCT_IMAGE_IDS[product.sku] ?? FALLBACK_IMAGE_ID;

    let image;
    try {
      image = await download(photoId);
    } catch (error) {
      console.warn(`⚠  ${product.sku}: ${error.message} — se conserva la imagen actual`);
      skipped += 1;
      continue;
    }

    const filename = `${crypto.randomUUID()}${image.ext}`;
    const absolutePath = path.join(UPLOAD_DIR, filename);

    try {
      await fs.writeFile(absolutePath, image.buffer);

      await prisma.$transaction([
        prisma.productImage.deleteMany({ where: { productId: product.id } }),
        prisma.productImage.create({
          data: {
            productId: product.id,
            url: `/uploads/products/${filename}`,
            altText: product.name,
            sortOrder: 0,
            isPrimary: true,
          },
        }),
      ]);

      console.log(`✓  ${product.sku} → /uploads/products/${filename}`);
      ok += 1;
    } catch (error) {
      await fs.unlink(absolutePath).catch(() => {});
      console.warn(`⚠  ${product.sku}: no se pudo guardar en BD — ${error.message}`);
      skipped += 1;
    }
  }

  console.log(`\nListo: ${ok} imagen(es) actualizada(s), ${skipped} omitida(s).`);
  console.log("Reinicia el backend si no veías la carpeta /uploads todavía.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
