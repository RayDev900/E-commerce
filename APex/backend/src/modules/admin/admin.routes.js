import { Router } from "express";
import { z } from "zod";

import * as adminController from "./admin.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";

const adminRouter = Router();

// Todas las rutas de admin requieren autenticación y rol ADMIN o SUPER_ADMIN
adminRouter.use(authenticate, authorize("ADMIN", "SUPER_ADMIN"));

/* ==================== DASHBOARD ==================== */

adminRouter.get("/dashboard/stats", adminController.getDashboardStats);

/* ==================== USUARIOS ==================== */

adminRouter.get("/users", adminController.getAllUsers);

adminRouter.post("/users", adminController.createUser);

adminRouter.get("/users/:id", adminController.getUserById);

adminRouter.delete("/users/:id", adminController.deleteUser);

const roleSchema = z.object({
  role: z.enum(["CUSTOMER", "ADMIN", "SUPER_ADMIN"]),
});

adminRouter.patch(
  "/users/:id/role",
  validate(roleSchema),
  adminController.updateUserRole
);

/* ==================== PRODUCTOS ==================== */

adminRouter.get("/products", adminController.getAllProducts);

adminRouter.patch("/products/:productId/status", adminController.toggleProductStatus);

const inventorySchema = z
  .object({
    quantity: z.number().int().nonnegative().optional(),
    minStock: z.number().int().nonnegative().optional(),
    note: z.string().max(300).optional(),
  })
  .refine((d) => d.quantity !== undefined || d.minStock !== undefined, {
    message: "Debes enviar quantity o minStock",
  });

adminRouter.patch(
  "/products/:productId/inventory",
  validate(inventorySchema),
  adminController.updateProductInventory
);

/* ==================== ÓRDENES ==================== */

adminRouter.get("/orders", adminController.getAllOrders);

adminRouter.get("/orders/:id", adminController.getOrderById);

const orderStatusSchema = z.object({
  status: z.enum([
    "PENDING",
    "PAID",
    "PREPARING",
    "READY_OR_SHIPPED",
    "DELIVERED",
    "CANCELLED",
  ]),
  note: z.string().optional(),
});

adminRouter.post("/orders", adminController.createOrderAdmin);

adminRouter.patch(
  "/orders/:id/status",
  validate(orderStatusSchema),
  adminController.updateOrderStatus
);

// Pago simulado (proyecto académico): aprobación manual por el admin
const paymentSchema = z.object({
  status: z.enum(["PENDING", "APPROVED", "FAILED", "REFUNDED"]),
});

adminRouter.patch(
  "/orders/:id/payment",
  validate(paymentSchema),
  adminController.updateOrderPayment
);

/* ==================== MARCAS Y ATRIBUTOS ==================== */

adminRouter.get("/brands", adminController.getBrands);

adminRouter.get("/categories/:id/attributes", adminController.getCategoryAttributes);

/* ==================== CATEGORÍAS ==================== */

adminRouter.get("/categories", adminController.getAllCategories);

const categorySchema = z.object({
  name: z.string().min(2, "El nombre es requerido"),
  slug: z.string().min(2, "El slug es requerido"),
  parentId: z.string().uuid().optional().nullable(),
  sortOrder: z.number().int().nonnegative().optional(),
  isActive: z.boolean().optional(),
});

adminRouter.post("/categories", validate(categorySchema), adminController.createCategory);

adminRouter.put(
  "/categories/:id",
  validate(categorySchema.partial()),
  adminController.updateCategory
);

adminRouter.delete("/categories/:id", adminController.deleteCategory);

/* ==================== RESEÑAS ==================== */

adminRouter.get("/reviews", adminController.getAllReviews);

const reviewSchema = z.object({
  isApproved: z.boolean(),
});

adminRouter.patch(
  "/reviews/:id/approve",
  validate(reviewSchema),
  adminController.approveReview
);

adminRouter.delete("/reviews/:id", adminController.deleteReview);

export { adminRouter };
