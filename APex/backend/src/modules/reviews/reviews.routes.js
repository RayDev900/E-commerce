import { Router } from "express";
import { getProductReviews } from "./reviews.controller.js";

const reviewsRouter = Router();

/* ==================== RESEÑAS PÚBLICAS ==================== */

// GET /api/reviews/products/:productId -> promedio, total e items aprobados
reviewsRouter.get("/products/:productId", getProductReviews);

export { reviewsRouter };
