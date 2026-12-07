import bcrypt from "bcrypt";
import { prisma } from "../src/config/prisma.js";
import {
  PRODUCT_IMAGE_IDS,
  FALLBACK_IMAGE_ID,
  unsplashUrl,
} from "./product-images.js";

// Slugs EXACTOS que usa el front en /catalogo?categoria=...
const CATEGORIES = [
  { name: "PCs Gaming", slug: "pcs-gaming" },
  { name: "Componentes", slug: "componentes" },
  { name: "Laptops", slug: "laptops" },
  { name: "Periféricos", slug: "perifericos" },
  { name: "Procesadores", slug: "procesadores" },
  { name: "Teclados", slug: "teclados" },
  { name: "Ratones", slug: "ratones" },
  { name: "Monitores", slug: "monitores" },
  { name: "Audio", slug: "audio" },
  { name: "Eco-Titanium", slug: "eco" },
  { name: "PC Armada", slug: "pcs-armadas" },
  { name: "Tarjetas GPU", slug: "gpu" },
  { name: "Tarjetas GPU", slug: "tarjetas-gpu" },
];

const BRANDS = [
  "ASUS",
  "MSI",
  "Gigabyte",
  "NVIDIA",
  "AMD",
  "Corsair",
  "Samsung",
  "Logitech",
  "Razer",
  "LG",
  "Anker",
  "Sony",
  "Seasonic",
];

// Cuentas públicas de demostración (solo para preview del portfolio).
// ¡NO usar contraseñas hardcodeadas en producción! Leer de variable de entorno.
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD ?? "CHANGE_ME";
const DEMO_ACCOUNTS = [
  { name: "Demo Admin", email: "demo-admin@apex.com", role: "ADMIN" },
  { name: "Demo Super Admin", email: "demo-super@apex.com", role: "SUPER_ADMIN" },
  { name: "Demo User", email: "demo-user@apex.com", role: "CUSTOMER" },
];

const PRODUCTS = [
  {
    sku: "ASUS-Z13-16-512",
    name: "ASUS Zenbook 13 OLED",
    slug: "asus-zenbook-13-oled",
    description: "Ultraligera con pantalla OLED 2.8K, Intel Core i7 y 16 GB de RAM. Ideal para productividad y Viajes.",
    price: 85000,
    comparePrice: 95000,
    categorySlug: "laptops",
    brand: "ASUS",
    isFeatured: true,
    specs: { procesador: "Intel Core i7-1355U", ram: "16GB", almacenamiento: "512GB SSD", pantalla: "13.3\" OLED 2.8K" },
    inventory: { quantity: 25, reserved: 0, minStock: 5 },
  },
  {
    sku: "MSI-GF63-16-1TB",
    name: "MSI GF63 Thin Gaming",
    slug: "msi-gf63-thin-gaming",
    description: "Laptop gamer con RTX 3050 y pantalla de 144 Hz para jugar y crear sin perder portabilidad.",
    price: 72000,
    comparePrice: 80000,
    categorySlug: "laptops",
    brand: "MSI",
    isFeatured: false,
    specs: { procesador: "Intel Core i5-12450H", ram: "16GB", gpu: "RTX 3050 4GB", pantalla: "15.6\" FHD 144Hz" },
    inventory: { quantity: 15, reserved: 2, minStock: 3 },
  },
  {
    sku: "MSI-MAG-32-1TB",
    name: "PC Desktop MSI MAG Infinite",
    slug: "msi-mag-infinite-s3",
    description: "Desktop gaming con Ryzen 7 y RTX 4070, ensamblado y probado para jugar en 1440p.",
    price: 95000,
    comparePrice: 105000,
    categorySlug: "pcs-armadas",
    brand: "MSI",
    isFeatured: false,
    specs: { procesador: "AMD Ryzen 7 7700", ram: "32GB DDR5", gpu: "RTX 4070 12GB", almacenamiento: "1TB NVMe" },
    inventory: { quantity: 8, reserved: 0, minStock: 2 },
  },
  {
    sku: "TITAN-OBSIDIAN-X",
    name: "Titan Obsidian X",
    slug: "titan-obsidian-x",
    description: "Equipo boutique ensamblado a mano con refrigeración líquida y 72 horas de pruebas de estrés. Listo para 4K Ultra.",
    price: 84999,
    comparePrice: 94999,
    categorySlug: "pcs-gaming",
    brand: "MSI",
    isFeatured: true,
    specs: { gpu: "RTX 4090", procesador: "Ryzen 7 7800X3D", ram: "32GB DDR5", almacenamiento: "2TB Gen5 NVMe", refrigeracion: "Líquida" },
    inventory: { quantity: 8, reserved: 0, minStock: 3 },
  },
  {
    sku: "GIGABYTE-RTX4070-12G",
    name: "Gigabyte RTX 4070 Windforce",
    slug: "gigabyte-rtx-4070-windforce",
    description: "Tarjeta gráfica con 12 GB GDDR6X y arquitectura Ada Lovelace para gaming y renderizado.",
    price: 58000,
    comparePrice: 62000,
    categorySlug: "gpu",
    brand: "Gigabyte",
    isFeatured: false,
    specs: { gpu: "RTX 4070", memoria: "12GB GDDR6X", interfaz: "PCIe 4.0 x16" },
    inventory: { quantity: 20, reserved: 3, minStock: 5 },
  },
  {
    sku: "RTX-4090-24GB",
    name: "NVIDIA GeForce RTX 4090 24 GB",
    slug: "nvidia-geforce-rtx-4090",
    description: "La tarjeta más potente de la generación Ada: ray tracing y DLSS para 4K Ultra, edición e IA.",
    price: 119999,
    comparePrice: 129999,
    categorySlug: "tarjetas-gpu",
    brand: "NVIDIA",
    isFeatured: true,
    specs: { gpu: "RTX 4090", memoria: "24GB GDDR6X", arquitectura: "Ada", interfaz: "PCIe 4.0 x16" },
    inventory: { quantity: 12, reserved: 0, minStock: 3 },
  },
  {
    sku: "RYZEN-7-7800X3D",
    name: "AMD Ryzen 7 7800X3D",
    slug: "amd-ryzen-7-7800x3d",
    description: "Procesador de 8 núcleos con 3D V-Cache, pensado para maximizar cuadros por segundo con bajo consumo.",
    price: 24999,
    comparePrice: 27999,
    categorySlug: "procesadores",
    brand: "AMD",
    isFeatured: true,
    specs: { procesador: "Ryzen 7 7800X3D", nucleos: "8", socket: "AM5", tdp: "120W", memoria: "DDR5" },
    inventory: { quantity: 20, reserved: 0, minStock: 5 },
  },
  {
    sku: "CORSAIR-VENGEANCE-32GB",
    name: "Corsair Vengeance 32GB DDR5",
    slug: "corsair-vengeance-32gb-ddr5",
    description: "Kit de memoria DDR5 6000 MHz CL30 para escritorio, con perfil listo para overclock.",
    price: 12000,
    comparePrice: 14000,
    categorySlug: "componentes",
    brand: "Corsair",
    isFeatured: false,
    specs: { ram: "32GB (2x16GB)", velocidad: "6000MHz", tipo: "DDR5", latencia: "CL30" },
    inventory: { quantity: 45, reserved: 0, minStock: 10 },
  },
  {
    sku: "SAMSUNG-990PRO-2TB",
    name: "SSD Samsung 990 Pro 2TB",
    slug: "samsung-990-pro-2tb",
    description: "NVMe M.2 PCIe 4.0 con lecturas de hasta 7450 MB/s para sistemas y bibliotecas de juegos.",
    price: 18000,
    comparePrice: 20000,
    categorySlug: "componentes",
    brand: "Samsung",
    isFeatured: false,
    specs: { almacenamiento: "2TB", interfaz: "PCIe 4.0 NVMe", lectura: "7450 MB/s" },
    inventory: { quantity: 35, reserved: 0, minStock: 8 },
  },
  {
    sku: "LOGITECH-G502",
    name: "Mouse Logitech G502 Hero",
    slug: "logitech-g502-hero",
    description: "Mouse gamer con sensor HERO 25K, 11 botones programables y peso ajustable.",
    price: 4500,
    comparePrice: 5500,
    categorySlug: "ratones",
    brand: "Logitech",
    isFeatured: false,
    specs: { sensor: "HERO 25K", dpi: "25600", botones: "11" },
    inventory: { quantity: 60, reserved: 5, minStock: 15 },
  },
  {
    sku: "RAZER-BLACKWIDOW",
    name: "Teclado Razer BlackWidow V4",
    slug: "razer-blackwidow-v4",
    description: "Teclado mecánico gamer con switches Green, iluminación Chroma RGB y teclas programables.",
    price: 13000,
    comparePrice: 15000,
    categorySlug: "teclados",
    brand: "Razer",
    isFeatured: false,
    specs: { switches: "Razer Green", iluminacion: "RGB Chroma", distribucion: "Español Latinoamérica" },
    inventory: { quantity: 40, reserved: 2, minStock: 8 },
  },
  {
    sku: "LG-27GN950",
    name: 'Monitor LG UltraGear 27" 4K',
    slug: "lg-27gn950",
    description: "Monitor gamer 4K UHD con Nano IPS, 144 Hz y respuesta de 1 ms para jugar y editar.",
    price: 42000,
    comparePrice: 48000,
    categorySlug: "monitores",
    brand: "LG",
    isFeatured: false,
    specs: { panel: "Nano IPS", resolucion: "4K UHD", frecuencia: "144Hz", respuesta: "1ms" },
    inventory: { quantity: 18, reserved: 1, minStock: 4 },
  },
  {
    sku: "MONITOR-OLED-240",
    name: 'Monitor OLED 27" 240 Hz',
    slug: "monitor-oled-27-240hz",
    description: "Negros perfectos y respuesta casi instantánea en un panel OLED de 240 Hz para competitivo y cine.",
    price: 42999,
    comparePrice: 49999,
    categorySlug: "monitores",
    brand: "LG",
    isFeatured: true,
    specs: { panel: "OLED", frecuencia: "240Hz", respuesta: "0.03ms", resolucion: "2560 x 1440" },
    inventory: { quantity: 3, reserved: 0, minStock: 2 },
  },
  {
    sku: "ANKER-HUB-8IN1",
    name: "Anker 555 USB-C Hub 8-en-1",
    slug: "anker-555-usb-c-hub",
    description: "Hub USB-C con HDMI 4K, dos puertos USB-A, lector de tarjetas y entrega de energía de 100 W.",
    price: 8500,
    comparePrice: 10000,
    categorySlug: "perifericos",
    brand: "Anker",
    isFeatured: false,
    imageId: FALLBACK_IMAGE_ID,
    specs: { puertos: "8-en-1", video: "HDMI 4K", energia: "100W PD" },
    inventory: { quantity: 50, reserved: 0, minStock: 12 },
  },
  {
    sku: "SONY-WH1000XM5",
    name: "Sony WH-1000XM5",
    slug: "sony-wh-1000xm5",
    description: "Audífonos inalámbricos con cancelación de ruido líder en la industria y audio Hi-Res.",
    price: 35000,
    comparePrice: 40000,
    categorySlug: "audio",
    brand: "Sony",
    isFeatured: false,
    imageId: "photo-1505740420928-5e560c06d30e",
    specs: { tipo: "Over-ear", conectividad: "Bluetooth 5.2", audio: "Hi-Res", bateria: "30 horas" },
    inventory: { quantity: 22, reserved: 1, minStock: 5 },
  },
  {
    sku: "SEASONIC-FOCUS-850",
    name: "Fuente Seasonic Focus GX-850 80+ Gold",
    slug: "seasonic-focus-gx-850",
    description: "Fuente modular de 850 W con certificación 80+ Gold y alta eficiencia energética para equipos gaming.",
    price: 15000,
    comparePrice: 17000,
    categorySlug: "eco",
    brand: "Seasonic",
    isFeatured: false,
    imageId: FALLBACK_IMAGE_ID,
    specs: { potencia: "850W", certificacion: "80+ Gold", modular: "Completa", eficiencia: "94%" },
    inventory: { quantity: 18, reserved: 0, minStock: 4 },
  },
];

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  const name = process.env.SEED_ADMIN_NAME || "Super Admin";

  if (!email || !password) {
    throw new Error(
      "SEED_ADMIN_EMAIL y SEED_ADMIN_PASSWORD son variables de entorno requeridas"
    );
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      password: hashedPassword,
      name,
      role: "SUPER_ADMIN",
      provider: "LOCAL",
    },
  });

  console.log("Super admin creado/verificado:", email);

  // Cuentas demo: idempotentes por email. La contraseña se reescribe para
  // que los botones del login funcionen siempre después de cada seed.
  const demoHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  for (const account of DEMO_ACCOUNTS) {
    await prisma.user.upsert({
      where: { email: account.email },
      update: { name: account.name, role: account.role, password: demoHash },
      create: {
        email: account.email,
        name: account.name,
        role: account.role,
        password: demoHash,
        provider: "LOCAL",
      },
    });
  }
  console.log(`Cuentas demo verificadas: ${DEMO_ACCOUNTS.length}`);

  // Catálogo de demo: idempotente por slug (categorías/marcas) y por sku (productos).
  let categoriesCreated = 0;
  for (const category of CATEGORIES) {
    const exists = await prisma.category.findUnique({ where: { slug: category.slug } });
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: { name: category.name, isActive: true },
      create: category,
    });
    if (!exists) categoriesCreated += 1;
  }

  let brandsCreated = 0;
  for (const brandName of BRANDS) {
    const exists = await prisma.brand.findUnique({ where: { name: brandName } });
    await prisma.brand.upsert({
      where: { name: brandName },
      update: {},
      create: { name: brandName, slug: brandName.toLowerCase().replace(/\s+/g, "-") },
    });
    if (!exists) brandsCreated += 1;
  }

  const categories = await prisma.category.findMany({
    where: { slug: { in: CATEGORIES.map((c) => c.slug) } },
    select: { id: true, slug: true },
  });
  const categoryIdBySlug = new Map(categories.map((c) => [c.slug, c.id]));

  const brands = await prisma.brand.findMany({
    where: { name: { in: BRANDS } },
    select: { id: true, name: true },
  });
  const brandIdByName = new Map(brands.map((b) => [b.name, b.id]));

  let productsCreated = 0;
  for (const product of PRODUCTS) {
    const { categorySlug, brand, inventory, imageId, ...productData } = product;
    const exists = await prisma.product.findUnique({ where: { sku: product.sku } });
    const relationData = {
      categoryId: categoryIdBySlug.get(categorySlug),
      brandId: brandIdByName.get(brand) ?? null,
    };

    const saved = await prisma.product.upsert({
      where: { sku: product.sku },
      update: { ...productData, ...relationData },
      create: { ...productData, ...relationData },
    });

    // Una sola foto principal por producto, servida desde Unsplash (Render no conserva uploads/).
    const url = unsplashUrl(imageId ?? PRODUCT_IMAGE_IDS[product.sku] ?? FALLBACK_IMAGE_ID);
    await prisma.productImage.deleteMany({ where: { productId: saved.id } });
    await prisma.productImage.create({
      data: {
        productId: saved.id,
        url,
        altText: product.name,
        sortOrder: 0,
        isPrimary: true,
      },
    });

    await prisma.inventory.upsert({
      where: { productId: saved.id },
      update: inventory,
      create: { productId: saved.id, ...inventory },
    });

    if (!exists) productsCreated += 1;
  }

  console.log(
    `Categorías: ${categoriesCreated} creadas, ${CATEGORIES.length} verificadas`
  );
  console.log(`Marcas: ${brandsCreated} creadas, ${BRANDS.length} verificadas`);
  console.log(
    `Productos: ${productsCreated} creados, ${PRODUCTS.length} verificados`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
