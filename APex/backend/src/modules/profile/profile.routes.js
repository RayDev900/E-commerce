import { Router } from "express";
import { z } from "zod";

import {
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  getOrders,
  getOrderById,
  getFavorites,
  addFavorite,
  removeFavorite,
  checkFavorite,
  createOrder,
  createReview,
  getMyReviews,
  updateProfile,
  changePassword,
} from "./profile.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.js";

const profileRouter = Router();

// Todos los endpoints requieren autenticación
profileRouter.use(authenticate);

/* ==================== DIRECCIONES ==================== */

const addressSchema = z.object({
  label: z.string().optional(),
  recipient: z.string().min(2, "El destinatario es requerido"),
  phone: z.string().optional(),
  street: z.string().min(2, "La calle es requerida"),
  sector: z.string().optional(),
  city: z.string().min(2, "La ciudad es requerida"),
  province: z.string().optional(),
  reference: z.string().optional(),
  isDefault: z.boolean().optional(),
});

profileRouter.get("/addresses", getAddresses);

profileRouter.post(
  "/addresses",
  validate(addressSchema),
  createAddress
);

profileRouter.put(
  "/addresses/:id",
  validate(addressSchema.partial()),
  updateAddress
);

profileRouter.delete("/addresses/:id", deleteAddress);

profileRouter.patch("/addresses/:id/default", setDefaultAddress);

/* ==================== PEDIDOS ==================== */

profileRouter.get("/orders", getOrders);

profileRouter.get("/orders/:id", getOrderById);

const checkoutSchema = z.object({
  addressId: z.string().uuid("ID de dirección inválido").optional(),
  deliveryType: z.enum(["PICKUP", "DELIVERY"]),
  notes: z.string().optional(),
  paymentMethod: z.enum(["CARD", "CASH", "TRANSFER"]).default("CARD"),
});

/* ==================== CUENTA ==================== */

const updateProfileSchema = z.object({
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres").optional(),
  phone: z.string().max(50).optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(8),
  newPassword: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
});

profileRouter.patch("/me", validate(updateProfileSchema), updateProfile);
profileRouter.patch("/password", validate(changePasswordSchema), changePassword);

profileRouter.post(
  "/orders",
  validate(checkoutSchema),
  createOrder
);

/* ==================== FAVORITOS ==================== */

const favoriteSchema = z.object({
  productId: z.string().uuid("ID de producto inválido"),
});

profileRouter.get("/favorites", getFavorites);

profileRouter.post(
  "/favorites",
  validate(favoriteSchema),
  addFavorite
);

profileRouter.delete("/favorites/:productId", removeFavorite);

profileRouter.get("/favorites/:productId/check", checkFavorite);

/* ==================== RESEÑAS ==================== */

const reviewSchema = z.object({
  productId: z.string().uuid("ID de producto inválido"),
  rating: z
    .number()
    .int()
    .min(1, "La calificación es de 1 a 5")
    .max(5, "La calificación es de 1 a 5"),
  title: z.string().max(120).optional(),
  comment: z.string().max(2000).optional(),
});

profileRouter.get("/reviews", getMyReviews);

profileRouter.post("/reviews", validate(reviewSchema), createReview);

export { profileRouter };
