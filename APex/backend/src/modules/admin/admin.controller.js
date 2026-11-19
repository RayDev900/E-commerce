import { z } from "zod";
import * as adminServices from "./admin.service.js";

/* ==================== DASHBOARD ==================== */

export const getDashboardStats = async (req, res) => {
  try {
    const stats = await adminServices.getDashboardStats();
    return res.status(200).json({
      message: "Estadísticas del dashboard obtenidas",
      data: stats,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error al obtener estadísticas",
      error: error.message,
    });
  }
};

/* ==================== USUARIOS ==================== */

const createUserSchema = z.object({
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres"),
  email: z.string().email("Email inválido"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
  role: z.enum(["CUSTOMER", "ADMIN", "SUPER_ADMIN"]).default("CUSTOMER"),
});

export const createUser = async (req, res) => {
  try {
    const parsed = createUserSchema.parse(req.body);
    const user = await adminServices.createUserAdmin(parsed, req.user?.role);
    return res.status(201).json({
      message: "Usuario creado exitosamente",
      data: user,
    });
  } catch (error) {
    const status = error.statusCode || (error.name === "ZodError" ? 400 : 500);
    return res.status(status).json({
      message: "Error al crear usuario",
      error: error.message,
    });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await adminServices.deleteUserAdmin(id, {
      requesterId: req.user?.id,
      requesterRole: req.user?.role,
    });
    return res.status(200).json({
      message: "Usuario eliminado exitosamente",
      data: result,
    });
  } catch (error) {
    const status = error.statusCode || 500;
    return res.status(status).json({
      message: "Error al eliminar usuario",
      error: error.message,
    });
  }
};

export const getAllUsers = async (req, res) => {
  try {
    const { page, limit, search, role } = req.query;
    const result = await adminServices.getAllUsers({
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      search,
      role,
    });
    return res.status(200).json({
      message: "Usuarios obtenidos exitosamente",
      data: result,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error al obtener usuarios",
      error: error.message,
    });
  }
};

export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await adminServices.getUserById(id);
    if (!user) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }
    return res.status(200).json({
      message: "Usuario obtenido exitosamente",
      data: user,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error al obtener usuario",
      error: error.message,
    });
  }
};

export const updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    const user = await adminServices.updateUserRole(id, role, req.user?.id);
    return res.status(200).json({
      message: "Rol de usuario actualizado",
      data: user,
    });
  } catch (error) {
    return res.status(400).json({
      message: "Error al actualizar rol",
      error: error.message,
    });
  }
};

/* ==================== PRODUCTOS ==================== */

export const getAllProducts = async (req, res) => {
  try {
    const { page, limit, search, isActive, categoryId } = req.query;
    const result = await adminServices.getAllProducts({
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      search,
      isActive,
      categoryId,
    });
    return res.status(200).json({
      message: "Productos obtenidos exitosamente",
      data: result,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error al obtener productos",
      error: error.message,
    });
  }
};

export const toggleProductStatus = async (req, res) => {
  try {
    const { productId } = req.params;
    const product = await adminServices.toggleProductStatus(productId);
    if (!product) {
      return res.status(404).json({ message: "Producto no encontrado" });
    }
    return res.status(200).json({
      message: `Producto ${product.isActive ? "activado" : "desactivado"}`,
      data: product,
    });
  } catch (error) {
    return res.status(400).json({
      message: "Error al cambiar estado del producto",
      error: error.message,
    });
  }
};

/* ==================== ÓRDENES ==================== */

export const getAllOrders = async (req, res) => {
  try {
    const { page, limit, status, userId, deliveryType, search } = req.query;
    const result = await adminServices.getAllOrders({
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      status,
      userId: userId ? parseInt(userId, 10) : undefined,
      deliveryType,
      search,
    });
    return res.status(200).json({
      message: "Órdenes obtenidas exitosamente",
      data: result,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error al obtener órdenes",
      error: error.message,
    });
  }
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({ message: "ID de orden inválido" });
    }
    const order = await adminServices.getOrderById(id);
    if (!order) {
      return res.status(404).json({ message: "Orden no encontrada" });
    }
    return res.status(200).json({
      message: "Orden obtenida exitosamente",
      data: order,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error al obtener la orden",
      error: error.message,
    });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({ message: "ID de orden inválido" });
    }
    const { status, note } = req.body;
    const changedById = req.user.id;

    const order = await adminServices.updateOrderStatus(id, status, changedById, note);
    if (!order) {
      return res.status(404).json({ message: "Orden no encontrada" });
    }
    return res.status(200).json({
      message: "Estado de orden actualizado",
      data: order,
    });
  } catch (error) {
    return res.status(400).json({
      message: "Error al actualizar orden",
      error: error.message,
    });
  }
};

export const updateOrderPayment = async (req, res) => {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({ message: "ID de orden inválido" });
    }
    const { status } = req.body;
    const order = await adminServices.updateOrderPayment(id, status, req.user.id);
    return res.status(200).json({
      message: `Pago ${status.toLowerCase()}`,
      data: order,
    });
  } catch (error) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: "Error al actualizar el pago",
      error: error.message,
    });
  }
};

/* ==================== ÓRDENES: CREAR DESDE EL PANEL ==================== */

const createOrderSchema = z.object({
  userId: z.number().int().positive("Selecciona un cliente válido"),
  deliveryType: z.enum(["PICKUP", "DELIVERY"]).default("PICKUP"),
  addressId: z.string().uuid("ID de dirección inválido").optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().uuid("ID de producto inválido"),
        quantity: z.number().int().min(1, "La cantidad debe ser al menos 1"),
      })
    )
    .min(1, "Agrega al menos un producto"),
  notes: z.string().max(500).optional(),
  paymentMethod: z.enum(["CARD", "CASH", "TRANSFER"]).default("CASH"),
  status: z.enum(["PENDING", "PAID"]).default("PENDING"),
});

export const createOrderAdmin = async (req, res) => {
  try {
    const parsed = createOrderSchema.parse(req.body);
    const order = await adminServices.createOrderAdmin(parsed, req.user?.id);
    return res.status(201).json({
      message: "Orden creada exitosamente",
      data: order,
    });
  } catch (error) {
    const status = error.statusCode || (error.name === "ZodError" ? 400 : 500);
    return res.status(status).json({
      message: "Error al crear la orden",
      error: error.message,
    });
  }
};

/* ==================== INVENTARIO ==================== */

export const updateProductInventory = async (req, res) => {
  try {
    const { productId } = req.params;
    if (!UUID_RE.test(productId)) {
      return res.status(400).json({ message: "ID de producto inválido" });
    }
    const { quantity, minStock, note } = req.body;
    const changedById = req.user?.id;
    const updated = await adminServices.updateProductInventory(productId, { quantity, minStock, note }, changedById);
    return res.status(200).json({
      message: "Inventario actualizado",
      data: updated,
    });
  } catch (error) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: "Error al actualizar inventario",
      error: error.message,
    });
  }
};

/* ==================== MARCAS Y ATRIBUTOS ==================== */

export const getBrands = async (req, res) => {
  try {
    const brands = await adminServices.getAllBrands();
    return res.status(200).json({
      message: "Marcas obtenidas exitosamente",
      data: brands,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error al obtener marcas",
      error: error.message,
    });
  }
};

export const getCategoryAttributes = async (req, res) => {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({ message: "ID de categoría inválido" });
    }
    const attributes = await adminServices.getCategoryAttributes(id);
    return res.status(200).json({
      message: "Atributos obtenidos exitosamente",
      data: attributes,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error al obtener atributos",
      error: error.message,
    });
  }
};

/* ==================== CATEGORÍAS ==================== */

export const getAllCategories = async (req, res) => {
  try {
    const categories = await adminServices.getAllCategories();
    return res.status(200).json({
      message: "Categorías obtenidas exitosamente",
      data: categories,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error al obtener categorías",
      error: error.message,
    });
  }
};

export const createCategory = async (req, res) => {
  try {
    const category = await adminServices.createCategory(req.body);
    return res.status(201).json({
      message: "Categoría creada exitosamente",
      data: category,
    });
  } catch (error) {
    return res.status(400).json({
      message: "Error al crear categoría",
      error: error.message,
    });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const category = await adminServices.updateCategory(id, req.body);
    return res.status(200).json({
      message: "Categoría actualizada exitosamente",
      data: category,
    });
  } catch (error) {
    return res.status(400).json({
      message: "Error al actualizar categoría",
      error: error.message,
    });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    await adminServices.deleteCategory(id);
    return res.status(200).json({
      message: "Categoría eliminada exitosamente",
    });
  } catch (error) {
    return res.status(400).json({
      message: "Error al eliminar categoría",
      error: error.message,
    });
  }
};

/* ==================== RESEÑAS ==================== */

export const getAllReviews = async (req, res) => {
  try {
    const { page, limit, isApproved, search } = req.query;
    const result = await adminServices.getAllReviews({
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      isApproved,
      search,
    });
    return res.status(200).json({
      message: "Reseñas obtenidas exitosamente",
      data: result,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error al obtener reseñas",
      error: error.message,
    });
  }
};

export const approveReview = async (req, res) => {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({ message: "ID de reseña inválido" });
    }
    const { isApproved } = req.body;
    const review = await adminServices.approveReview(id, isApproved);
    return res.status(200).json({
      message: `Reseña ${isApproved ? "aprobada" : "rechazada"}`,
      data: review,
    });
  } catch (error) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: "Error al actualizar reseña",
      error: error.message,
    });
  }
};

export const deleteReview = async (req, res) => {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({ message: "ID de reseña inválido" });
    }
    const deleted = await adminServices.deleteReview(id);
    if (!deleted) {
      return res.status(404).json({ message: "Reseña no encontrada" });
    }
    return res.status(200).json({ message: "Reseña eliminada exitosamente" });
  } catch (error) {
    const status = error.statusCode || 500;
    return res.status(status).json({
      message: "Error al eliminar reseña",
      error: error.message,
    });
  }
};
