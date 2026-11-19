import { z } from "zod";
import * as profileServices from "./profile.service.js";

const checkoutSchema = z.object({
  addressId: z.string().uuid("ID de dirección inválido").optional(),
  deliveryType: z.enum(["PICKUP", "DELIVERY"]),
  notes: z.string().optional(),
  // Pago simulado (proyecto académico): se registra, nunca se cobra.
  paymentMethod: z.enum(["CARD", "CASH", "TRANSFER"]).default("CARD"),
});

export const getAddresses = async (req, res) => {
  try {
    const addresses = await profileServices.listAddresses(req.user.id);
    return res.status(200).json({
      message: "Direcciones obtenidas exitosamente",
      data: addresses,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error al obtener direcciones",
      error: error.message,
    });
  }
};

export const createAddress = async (req, res) => {
  try {
    const address = await profileServices.createAddress(req.user.id, req.body);
    return res.status(201).json({
      message: "Dirección creada exitosamente",
      data: address,
    });
  } catch (error) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: "Error al crear dirección",
      error: error.message,
    });
  }
};

export const updateAddress = async (req, res) => {
  try {
    const { id } = req.params;
    const address = await profileServices.updateAddress(req.user.id, id, req.body);
    if (!address) {
      return res.status(404).json({ message: "Dirección no encontrada" });
    }
    return res.status(200).json({
      message: "Dirección actualizada exitosamente",
      data: address,
    });
  } catch (error) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: "Error al actualizar dirección",
      error: error.message,
    });
  }
};

export const deleteAddress = async (req, res) => {
  try {
    const { id } = req.params;
    await profileServices.deleteAddress(req.user.id, id);
    return res.status(200).json({
      message: "Dirección eliminada exitosamente",
    });
  } catch (error) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: "Error al eliminar dirección",
      error: error.message,
    });
  }
};

export const setDefaultAddress = async (req, res) => {
  try {
    const { id } = req.params;
    const address = await profileServices.setDefaultAddress(req.user.id, id);
    return res.status(200).json({
      message: "Dirección predeterminada actualizada",
      data: address,
    });
  } catch (error) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: "Error al actualizar dirección predeterminada",
      error: error.message,
    });
  }
};

/* ==================== PEDIDOS ==================== */

export const getOrders = async (req, res) => {
  try {
    const orders = await profileServices.listOrders(req.user.id);
    return res.status(200).json({
      message: "Pedidos obtenidos exitosamente",
      data: orders,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error al obtener pedidos",
      error: error.message,
    });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await profileServices.getOrderById(req.user.id, id);
    if (!order) {
      return res.status(404).json({ message: "Pedido no encontrado" });
    }
    return res.status(200).json({
      message: "Pedido obtenido exitosamente",
      data: order,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error al obtener pedido",
      error: error.message,
    });
  }
};

/* ==================== FAVORITOS ==================== */

export const getFavorites = async (req, res) => {
  try {
    const favorites = await profileServices.listFavorites(req.user.id);
    return res.status(200).json({
      message: "Favoritos obtenidos exitosamente",
      data: favorites,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error al obtener favoritos",
      error: error.message,
    });
  }
};

export const addFavorite = async (req, res) => {
  try {
    const { productId } = req.body;
    const favorite = await profileServices.addFavorite(req.user.id, productId);
    return res.status(201).json({
      message: "Producto agregado a favoritos",
      data: favorite,
    });
  } catch (error) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: "Error al agregar a favoritos",
      error: error.message,
    });
  }
};

export const removeFavorite = async (req, res) => {
  try {
    const { productId } = req.params;
    await profileServices.removeFavorite(req.user.id, productId);
    return res.status(200).json({
      message: "Producto eliminado de favoritos",
    });
  } catch (error) {
    return res.status(400).json({
      message: "Error al eliminar de favoritos",
      error: error.message,
    });
  }
};

export const checkFavorite = async (req, res) => {
  try {
    const { productId } = req.params;
    const isFav = await profileServices.isFavorite(req.user.id, productId);
    return res.status(200).json({
      message: "Estado de favorito consultado",
      data: { isFavorite: isFav },
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error al consultar favorito",
      error: error.message,
    });
  }
};

/* ==================== RESEÑAS ==================== */

const createReviewSchema = z.object({
  productId: z.string().uuid("ID de producto inválido"),
  rating: z.number().int().min(1, "La calificación es de 1 a 5").max(5, "La calificación es de 1 a 5"),
  title: z.string().max(120).optional(),
  comment: z.string().max(2000).optional(),
});

export const createReview = async (req, res) => {
  try {
    const payload = createReviewSchema.parse(req.body);
    const review = await profileServices.upsertReview(req.user.id, payload);
    return res.status(201).json({
      message: "Reseña guardada exitosamente",
      data: review,
    });
  } catch (error) {
    const status = error.statusCode || (error.name === "ZodError" ? 400 : 500);
    return res.status(status).json({
      message: "Error al guardar la reseña",
      error: error.message,
    });
  }
};

export const getMyReviews = async (req, res) => {
  try {
    const reviews = await profileServices.listMyReviews(req.user.id);
    return res.status(200).json({
      message: "Reseñas obtenidas exitosamente",
      data: reviews,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error al obtener reseñas",
      error: error.message,
    });
  }
};

export const createOrder = async (req, res) => {
  try {
    const { addressId, deliveryType, notes, paymentMethod } = checkoutSchema.parse(req.body);
    const order = await profileServices.createOrderFromCart(req.user.id, {
      addressId,
      deliveryType,
      notes,
      paymentMethod,
    });
    return res.status(201).json({
      message: "Orden creada exitosamente",
      data: order,
    });
  } catch (error) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: "Error al crear orden",
      error: error.message,
    });
  }
};

/* ==================== CUENTA ==================== */

export const updateProfile = async (req, res) => {
  try {
    const user = await profileServices.updateProfile(req.user.id, req.body);
    return res.status(200).json({
      message: "Datos actualizados exitosamente",
      data: user,
    });
  } catch (error) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: "Error al actualizar los datos",
      error: error.message,
    });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    await profileServices.changePassword(req.user.id, { currentPassword, newPassword });
    return res.status(200).json({ message: "Contraseña actualizada. Vuelve a iniciar sesión." });
  } catch (error) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: "Error al cambiar la contraseña",
      error: error.message,
    });
  }
};
