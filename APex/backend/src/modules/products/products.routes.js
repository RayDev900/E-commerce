import { Router } from 'express';
import * as productController from './product.controller.js';
import * as imageController from './product.images.controller.js';
import { uploadProductImages } from './products.upload.js';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';

const productRouter = Router();

// Envuelve multer para responder 400 (no 500) ante archivos inválidos o demasiado grandes
const handleUpload = (req, res, next) => {
  uploadProductImages(req, res, (err) => {
    if (err) {
      const status = err.statusCode || (err.code === 'LIMIT_FILE_SIZE' ? 400 : 400);
      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'La imagen supera el máximo permitido (5 MB)'
          : err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE'
            ? 'Máximo 8 imágenes por subida'
            : err.message || 'Error al procesar la imagen';
      return res.status(status).json({ message });
    }
    next();
  });
};

// Rutas públicas (lectura)
productRouter.get('/', productController.getAllProducts);
productRouter.get('/featured', productController.getFeaturedProducts);
productRouter.get('/category/:category', productController.getProductByCategory);
productRouter.get('/slug/:slug', productController.getProductBySlug);
productRouter.get('/specs', productController.getProductsBySpecs);
productRouter.get('/:productId', productController.getProductById);

// Rutas protegidas (escritura - solo ADMIN y SUPER_ADMIN)
productRouter.post(
  '/',
  authenticate,
  authorize('ADMIN', 'SUPER_ADMIN'),
  productController.createProduct
);
productRouter.put(
  '/:productId',
  authenticate,
  authorize('ADMIN', 'SUPER_ADMIN'),
  productController.updateProduct
);
productRouter.delete(
  '/:productId',
  authenticate,
  authorize('ADMIN', 'SUPER_ADMIN'),
  productController.deleteProduct
);

/* ==================== IMÁGENES DE PRODUCTO ==================== */

productRouter.post(
  '/:productId/images',
  authenticate,
  authorize('ADMIN', 'SUPER_ADMIN'),
  handleUpload,
  imageController.uploadImages
);
productRouter.delete(
  '/:productId/images/:imageId',
  authenticate,
  authorize('ADMIN', 'SUPER_ADMIN'),
  imageController.deleteImage
);
productRouter.patch(
  '/:productId/images/:imageId/primary',
  authenticate,
  authorize('ADMIN', 'SUPER_ADMIN'),
  imageController.setPrimaryImage
);
productRouter.patch(
  '/:productId/images/:imageId',
  authenticate,
  authorize('ADMIN', 'SUPER_ADMIN'),
  imageController.updateImageAlt
);

export { productRouter };
