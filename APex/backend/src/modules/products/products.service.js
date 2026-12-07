import { prisma } from '../../config/prisma.js';
import { removeUploadedFile } from './products.upload.js';

const imagesInclude = {
    orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }, { id: "asc" }],
};

const CARD_INCLUDE = {
    images: imagesInclude,
    category: {
        select: { id: true, name: true, slug: true },
    },
    inventory: {
        select: { quantity: true, reserved: true },
    },
};

//USER SERVICES
const getAllProducts = async () => {
    return await prisma.product.findMany({
        where: { isActive: true },
        include: CARD_INCLUDE,
        orderBy: { createdAt: "desc" },
    });
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Productos destacados para el carrusel del home (fotos reales desde la BD) */
const getFeaturedProducts = async () => {
    return await prisma.product.findMany({
        where: { isActive: true, isFeatured: true },
        include: CARD_INCLUDE,
        orderBy: { createdAt: "desc" },
    });
}

const getProductByCategory = async (categoryId) => {
    // Acepta un id de categoría (UUID) o un slug ("laptops")
    const where = UUID_RE.test(categoryId)
        ? { categoryId }
        : { category: { slug: categoryId } };
    const products = await prisma.product.findMany({
        where: { ...where, isActive: true },
        include: CARD_INCLUDE,
        orderBy: { createdAt: "desc" },
    });
    return products;
}

const getProductBySlug = async (slug) => {
    const product = await prisma.product.findUnique({
        where: { slug },
        include: {
            images: imagesInclude,
            category: true,
            brand: true,
            inventory: {
                select: { quantity: true, reserved: true },
            },
        },
    });
    return product;
}

const getProductsBySpecs = async (specs) => {
    if (!specs || typeof specs !== "object" || Object.keys(specs).length === 0) {
        return await prisma.product.findMany({
            where: { isActive: true },
            include: CARD_INCLUDE,
            orderBy: { createdAt: "desc" },
        });
    }

    const conditions = Object.entries(specs).map(([key, value]) => ({
        specs: {
            path: [key],
            equals: value
        }
    }));

    return await prisma.product.findMany({
        where: {
            isActive: true,
            ...(conditions.length === 1 ? conditions[0] : { AND: conditions }),
        },
        include: CARD_INCLUDE,
        orderBy: { createdAt: "desc" },
    });
}


const getProductById = async (productId) => {
    const product = await prisma.product.findUnique({
        where: { id: productId },
        include: {
            images: imagesInclude,
            category: true,
            brand: true,
            inventory: {
                select: { quantity: true, reserved: true, minStock: true },
            },
        },
    });
    return product;
};

//ADMIN SERVICES
const createProduct = async (productData) => {
    const { images, ...data } = productData;
    const product = await prisma.product.create({
        data: {
            ...data,
            // Todo producto nace con inventario en 0 (en la UI se muestra "Agotado" hasta asignar stock)
            inventory: {
                create: { quantity: 0, reserved: 0, minStock: 0 },
            },
        },
        include: { images: imagesInclude },
    });
    return product;
}

const updateProduct = async (productId, productData) => {
    const { images, ...data } = productData;
    const product = await prisma.product.update({
        where: { id: productId },
        data,
        include: { images: imagesInclude },
    });
    return product;
}

const deleteProduct = async (productId) => {
    const images = await prisma.productImage.findMany({
        where: { productId },
        select: { url: true },
    });
    const product = await prisma.product.delete({
        where: { id: productId }
    });
    // Las filas ProductImage caen en cascada; los archivos en disco no.
    await Promise.all(images.map((img) => removeUploadedFile(img.url)));
    return product;
}

/* ==================== IMÁGENES DE PRODUCTO ==================== */

const MAX_IMAGES_PER_PRODUCT = 8;

/** Crear registros ProductImage para los archivos ya subidos a disco */
async function addProductImages(productId, files) {
    const product = await prisma.product.findUnique({
        where: { id: productId },
        select: { id: true, _count: { select: { images: true } } },
    });
    if (!product) {
        const error = new Error("Producto no encontrado");
        error.statusCode = 404;
        throw error;
    }

    const available = MAX_IMAGES_PER_PRODUCT - product._count.images;
    if (available <= 0) {
        const error = new Error(`El producto ya tiene el máximo de ${MAX_IMAGES_PER_PRODUCT} imágenes`);
        error.statusCode = 400;
        throw error;
    }

    const accepted = files.slice(0, available);
    const baseSort = product._count.images;

    return await prisma.$transaction(async (tx) => {
        for (let i = 0; i < accepted.length; i++) {
            const file = accepted[i];
            await tx.productImage.create({
                data: {
                    productId,
                    url: `/uploads/products/${file.filename}`,
                    altText: file.originalname?.replace(/\.[^.]+$/, "") || null,
                    sortOrder: baseSort + i,
                    isPrimary: product._count.images === 0 && i === 0,
                },
            });
        }
        return tx.productImage.findMany({
            where: { productId },
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }, { id: "asc" }],
        });
    });
}

/** Eliminar una imagen (fila + archivo en disco). Devuelve la imagen eliminada. */
async function deleteProductImage(productId, imageId) {
    const image = await prisma.productImage.findFirst({
        where: { id: imageId, productId },
    });
    if (!image) {
        const error = new Error("Imagen no encontrada");
        error.statusCode = 404;
        throw error;
    }

    await prisma.$transaction(async (tx) => {
        await tx.productImage.delete({ where: { id: image.id } });

        if (image.isPrimary) {
            // Reasignar como principal la siguiente imagen por orden
            const next = await tx.productImage.findFirst({
                where: { productId },
                orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
            });
            if (next) {
                await tx.productImage.update({
                    where: { id: next.id },
                    data: { isPrimary: true },
                });
            }
        }
    });

    return image;
}

/** Marcar una imagen como principal (desmarca las demás) */
async function setPrimaryImage(productId, imageId) {
    const image = await prisma.productImage.findFirst({
        where: { id: imageId, productId },
    });
    if (!image) {
        const error = new Error("Imagen no encontrada");
        error.statusCode = 404;
        throw error;
    }

    return await prisma.$transaction(async (tx) => {
        await tx.productImage.updateMany({
            where: { productId, isPrimary: true, NOT: { id: imageId } },
            data: { isPrimary: false },
        });
        return tx.productImage.update({
            where: { id: imageId },
            data: { isPrimary: true },
        });
    });
}

/** Actualizar texto alternativo de una imagen */
async function updateProductImageAlt(productId, imageId, altText) {
    const image = await prisma.productImage.findFirst({
        where: { id: imageId, productId },
    });
    if (!image) {
        const error = new Error("Imagen no encontrada");
        error.statusCode = 404;
        throw error;
    }

    return await prisma.productImage.update({
        where: { id: imageId },
        data: { altText: altText?.trim() || null },
    });
}

export default {
    getAllProducts,
    getFeaturedProducts,
    getProductByCategory,
    getProductBySlug,
    getProductsBySpecs,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
    // Imágenes
    addProductImages,
    deleteProductImage,
    setPrimaryImage,
    updateProductImageAlt,
}
