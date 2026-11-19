import * as cartServices from "./cart.service.js";

/** Obtener el carrito del usuario autenticado */
export const getCart = async (req, res) => {
  try {
    const cart = await cartServices.getCart(req.user.id);
    if (!cart) {
      return res.status(200).json({
        message: "El carrito está vacío",
        data: null,
      });
    }
    return res.status(200).json({
      message: "Carrito obtenido exitosamente",
      data: cart,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error al obtener carrito",
      error: error.message,
    });
  }
};

/** Obtener resumen del carrito (para mostrar en el header/checkout) */
export const getCartSummary = async (req, res) => {
  try {
    const summary = await cartServices.getCartSummary(req.user.id);
    return res.status(200).json({
      message: "Resumen del carrito obtenido",
      data: summary,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error al obtener resumen del carrito",
      error: error.message,
    });
  }
};

/** Agregar un producto al carrito */
export const addItemToCart = async (req, res) => {
  try {
    const { productId, quantity } = req.body;
    const result = await cartServices.addItemToCart(req.user.id, productId, quantity);
    return res.status(200).json({
      message: "Producto agregado al carrito",
      data: result.cart,
    });
  } catch (error) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: "Error al agregar al carrito",
      error: error.message,
    });
  }
};

/** Actualizar la cantidad de un item del carrito */
export const updateCartItem = async (req, res) => {
  try {
    const { productId } = req.params;
    const { quantity } = req.body;
    const item = await cartServices.updateCartItem(req.user.id, productId, quantity);
    return res.status(200).json({
      message: "Item del carrito actualizado",
      data: item,
    });
  } catch (error) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: "Error al actualizar item del carrito",
      error: error.message,
    });
  }
};

/** Remover un producto del carrito */
export const removeCartItem = async (req, res) => {
  try {
    const { productId } = req.params;
    const result = await cartServices.removeCartItem(req.user.id, productId);
    return res.status(200).json({
      message: "Producto eliminado del carrito",
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
      message: "Error al eliminar item del carrito",
      error: error.message,
    });
  }
};

/** Limpiar todo el carrito */
export const clearCart = async (req, res) => {
  try {
    const result = await cartServices.clearCart(req.user.id);
    return res.status(200).json({
      message: "Carrito vaciado exitosamente",
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
      message: "Error al vaciar carrito",
      error: error.message,
    });
  }
};
