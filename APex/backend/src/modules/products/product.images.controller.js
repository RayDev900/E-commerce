import productService from './products.service.js';
import { removeUploadedFile, verifyImageSignature } from './products.upload.js';

/** POST /products/:productId/images — multipart (campo "images"), solo admins */
export const uploadImages = async (req, res) => {
    const files = req.files ?? [];
    try {
        if (files.length === 0) {
            return res.status(400).json({ message: "No se recibieron imágenes (campo 'images')" });
        }

        // Verificación definitiva por magic bytes: el MIME lo pone el cliente y puede mentir
        for (const file of files) {
            const detected = await verifyImageSignature(file.path);
            if (!detected) {
                const error = new Error(`El archivo "${file.originalname}" no es una imagen válida (JPG, PNG, WebP, GIF o AVIF).`);
                error.statusCode = 400;
                throw error;
            }
        }

        const images = await productService.addProductImages(req.params.productId, files);
        return res.status(201).json({
            message: "Imágenes subidas exitosamente",
            data: images,
        });
    } catch (error) {
        // Si falla la persistencia, limpiar los archivos recién subidos
        await Promise.all(files.map((f) => removeUploadedFile(`/uploads/products/${f.filename}`)));
        const status = error.statusCode || 500;
        return res.status(status).json({
            message: "Error al subir imágenes",
            error: error.message,
        });
    }
};

/** DELETE /products/:productId/images/:imageId — borra fila y archivo, solo admins */
export const deleteImage = async (req, res) => {
    try {
        const image = await productService.deleteProductImage(req.params.productId, req.params.imageId);
        await removeUploadedFile(image.url);
        return res.status(200).json({ message: "Imagen eliminada exitosamente" });
    } catch (error) {
        const status = error.statusCode || 500;
        return res.status(status).json({
            message: "Error al eliminar imagen",
            error: error.message,
        });
    }
};

/** PATCH /products/:productId/images/:imageId/primary — marca como principal, solo admins */
export const setPrimaryImage = async (req, res) => {
    try {
        const image = await productService.setPrimaryImage(req.params.productId, req.params.imageId);
        return res.status(200).json({
            message: "Imagen principal actualizada",
            data: image,
        });
    } catch (error) {
        const status = error.statusCode || 500;
        return res.status(status).json({
            message: "Error al marcar imagen principal",
            error: error.message,
        });
    }
};

/** PATCH /products/:productId/images/:imageId — actualiza altText, solo admins */
export const updateImageAlt = async (req, res) => {
    try {
        const { altText } = req.body ?? {};
        if (altText !== undefined && altText !== null && typeof altText !== "string") {
            return res.status(400).json({ message: "altText debe ser texto" });
        }
        if (typeof altText === "string" && altText.length > 300) {
            return res.status(400).json({ message: "altText no puede exceder 300 caracteres" });
        }
        const image = await productService.updateProductImageAlt(req.params.productId, req.params.imageId, altText);
        return res.status(200).json({
            message: "Imagen actualizada",
            data: image,
        });
    } catch (error) {
        const status = error.statusCode || 500;
        return res.status(status).json({
            message: "Error al actualizar imagen",
            error: error.message,
        });
    }
};
