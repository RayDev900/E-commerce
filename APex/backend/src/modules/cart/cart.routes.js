import { Router } from "express";
import { z } from "zod";

import {
  getCart,
  getCartSummary,
  addItemToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
} from "./cart.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.js";

const cartRouter = Router();

// Todas las rutas de carrito requieren autenticación
cartRouter.use(authenticate);

/* ==================== CARRITO ==================== */

const cartItemSchema = z.object({
  productId: z.string().uuid("ID de producto inválido"),
  quantity: z
    .number()
    .int()
    .min(1, "La cantidad debe ser al menos 1")
    .default(1),
});

cartRouter.get("/", getCart);

cartRouter.get("/summary", getCartSummary);

cartRouter.post(
  "/items",
  validate(cartItemSchema),
  addItemToCart
);

cartRouter.put(
  "/items/:productId",
  validate(cartItemSchema.omit({ productId: true })),
  updateCartItem
);

cartRouter.delete("/items/:productId", removeCartItem);

cartRouter.delete("/", clearCart);

export { cartRouter };
