import bcrypt from "bcrypt";
import { prisma } from "../../config/prisma.js";

/* ==================== DIRECCIONES ==================== */

/** Listar todas las direcciones del usuario */
async function listAddresses(userId) {
  return await prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });
}

/** Obtener una dirección por id (perteneciente al usuario) */
async function getAddressById(userId, addressId) {
  return await prisma.address.findFirst({
    where: { id: addressId, userId },
  });
}

/** Crear una dirección para el usuario */
async function createAddress(userId, data) {
  const { label, recipient, phone, street, sector, city, province, reference, isDefault } = data;

  return await prisma.$transaction(async (tx) => {
    // Si se marca como predeterminada, quitar el predeterminado a las demás
    if (isDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.address.create({
      data: {
        userId,
        label,
        recipient,
        phone,
        street,
        sector,
        city,
        province,
        reference,
        isDefault: isDefault || false,
      },
    });
  });
}

/** Actualizar una dirección del usuario (solo la suya) */
async function updateAddress(userId, addressId, data) {
  const { label, recipient, phone, street, sector, city, province, reference, isDefault } = data;

  return await prisma.$transaction(async (tx) => {
    const existing = await tx.address.findFirst({
      where: { id: addressId, userId },
    });
    if (!existing) {
      const error = new Error("Dirección no encontrada");
      error.statusCode = 404;
      throw error;
    }

    if (isDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    // Solo actualizar los campos presentes; isDefault solo cambia si vino explícito
    const update = {};
    for (const [key, value] of Object.entries({ label, recipient, phone, street, sector, city, province, reference })) {
      if (value !== undefined) update[key] = value;
    }
    if (isDefault !== undefined) update.isDefault = Boolean(isDefault);

    return tx.address.update({
      where: { id: existing.id },
      data: update,
    });
  });
}

/** Eliminar una dirección del usuario (solo la suya) */
async function deleteAddress(userId, addressId) {
  const existing = await prisma.address.findFirst({
    where: { id: addressId, userId },
  });
  if (!existing) {
    const error = new Error("Dirección no encontrada");
    error.statusCode = 404;
    throw error;
  }
  return await prisma.address.delete({
    where: { id: existing.id },
  });
}

/** Marcar una dirección como predeterminada (solo una del usuario) */
async function setDefaultAddress(userId, addressId) {
  return await prisma.$transaction(async (tx) => {
    const existing = await tx.address.findFirst({
      where: { id: addressId, userId },
    });
    if (!existing) {
      const error = new Error("Dirección no encontrada");
      error.statusCode = 404;
      throw error;
    }

    await tx.address.updateMany({
      where: { userId, isDefault: true },
      data: { isDefault: false },
    });

    return tx.address.update({
      where: { id: existing.id },
      data: { isDefault: true },
    });
  });
}

/* ==================== PEDIDOS ==================== */

/** Listar pedidos del usuario con sus items */
async function listOrders(userId) {
  return await prisma.order.findMany({
    where: { userId },
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              price: true,
              images: {
                where: { isPrimary: true },
                select: { url: true },
              },
            },
          },
        },
      },
      address: true,
      payments: {
        select: {
          id: true,
          method: true,
          status: true,
          amount: true,
          currency: true,
          createdAt: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

/** Obtener el detalle de un pedido del usuario */
async function getOrderById(userId, orderId) {
  return await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              price: true,
              images: {
                where: { isPrimary: true },
                select: { url: true },
              },
            },
          },
        },
      },
      address: true,
      payments: true,
      statusHistory: {
        include: {
          changedBy: {
            select: { id: true, name: true },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

/* ==================== CHECKOUT ==================== */

/** Crear una orden desde el carrito del usuario */
async function createOrderFromCart(userId, { addressId, deliveryType, notes, paymentMethod = "CARD" }) {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        include: {
          product: {
            include: { inventory: true },
          },
        },
      },
    },
  });

  if (!cart || cart.items.length === 0) {
    const error = new Error("El carrito está vacío");
    error.statusCode = 400;
    throw error;
  }

  // Validar stock y calcular totales
  let subtotal = 0;
  const orderItemsData = [];

  for (const item of cart.items) {
    const product = item.product;
    if (!product.isActive) {
      const error = new Error(`El producto ${product.name} no está disponible`);
      error.statusCode = 400;
      throw error;
    }
    const available = product.inventory
      ? product.inventory.quantity - product.inventory.reserved
      : 0;
    if (item.quantity > available) {
      const error = new Error(`Stock insuficiente para ${product.name}. Disponible: ${available}`);
      error.statusCode = 400;
      throw error;
    }
    subtotal += Number(product.price) * item.quantity;
    orderItemsData.push({
      productId: product.id,
      quantity: item.quantity,
      unitPrice: product.price,
      totalPrice: Number(product.price) * item.quantity,
      productName: product.name,
      sku: product.sku,
    });
  }

  const shippingCost = 0;
  const tax = 0;
  const total = subtotal + shippingCost + tax;

  return await prisma.$transaction(async (tx) => {
    // Crear la orden
    const order = await tx.order.create({
      data: {
        userId,
        deliveryType,
        addressId: addressId || null,
        subtotal,
        shippingCost,
        tax,
        total,
        notes: notes || null,
        status: "PENDING",
        items: {
          create: orderItemsData,
        },
        payments: {
          create: {
            method: paymentMethod,
            status: "PENDING",
            amount: total,
            currency: "DOP",
            // Proyecto académico: no hay pasarela real detrás de este pago.
            gateway: "SIMULATED",
          },
        },
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                price: true,
                images: {
                  where: { isPrimary: true },
                  select: { url: true },
                },
              },
            },
          },
        },
        address: true,
        payments: true,
      },
    });

    // Actualizar inventario (reservar/vender)
    for (const item of cart.items) {
      await tx.inventory.update({
        where: { productId: item.productId },
        data: {
          quantity: { decrement: item.quantity },
        },
      });
      await tx.stockMovement.create({
        data: {
          productId: item.productId,
          type: "SALE_ONLINE",
          quantity: -item.quantity,
          orderId: order.id,
          note: `Venta online orden ${order.orderNumber}`,
        },
      });
    }

    // Limpiar carrito
    await tx.cartItem.deleteMany({
      where: { cartId: cart.id },
    });

    return order;
  });
}

/* ==================== FAVORITOS (WISHLIST) ==================== */

/** Listar productos favoritos del usuario */
async function listFavorites(userId) {
  return await prisma.wishlist.findMany({
    where: { userId },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          price: true,
          comparePrice: true,
          isActive: true,
          images: {
            where: { isPrimary: true },
            select: { url: true, altText: true },
          },
          inventory: {
            select: { quantity: true, reserved: true },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

/** Agregar un producto a favoritos */
async function addFavorite(userId, productId) {
  const existing = await prisma.wishlist.findUnique({
    where: { userId_productId: { userId, productId } },
  });

  if (existing) {
    const error = new Error("El producto ya está en favoritos");
    error.statusCode = 409;
    throw error;
  }

  return await prisma.wishlist.create({
    data: { userId, productId },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          images: {
            where: { isPrimary: true },
            select: { url: true },
          },
        },
      },
    },
  });
}

/** Remover un producto de favoritos */
async function removeFavorite(userId, productId) {
  return await prisma.wishlist.delete({
    where: { userId_productId: { userId, productId } },
  });
}

/** Verificar si un producto está en favoritos */
async function isFavorite(userId, productId) {
  const item = await prisma.wishlist.findUnique({
    where: { userId_productId: { userId, productId } },
    select: { id: true },
  });
  return !!item;
}

/* ==================== RESEÑAS ==================== */

/** Crear o actualizar la reseña del usuario para un producto (único user+product) */
async function upsertReview(userId, { productId, rating, title, comment }) {
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true, name: true, isActive: true } });
  if (!product) {
    const error = new Error("Producto no encontrado");
    error.statusCode = 404;
    throw error;
  }

  // Compra verificada: existe un ítem de este producto en una orden del usuario pagada/enviada/entregada
  const purchased = await prisma.orderItem.findFirst({
    where: {
      productId,
      order: { userId, status: { in: ["PAID", "PREPARING", "READY_OR_SHIPPED", "DELIVERED"] } },
    },
    select: { id: true },
  });

  const data = {
    rating,
    title: title?.trim() || null,
    comment: comment?.trim() || null,
    isVerifiedBuyer: Boolean(purchased),
    isApproved: true,
  };

  return await prisma.review.upsert({
    where: { userId_productId: { userId, productId } },
    update: data,
    create: { userId, productId, ...data },
    include: {
      product: { select: { id: true, name: true, slug: true } },
      user: { select: { id: true, name: true } },
    },
  });
}

/** Listar las reseñas del usuario (para prellenar la ficha) */
async function listMyReviews(userId) {
  return await prisma.review.findMany({
    where: { userId },
    include: { product: { select: { id: true, name: true, slug: true, images: { where: { isPrimary: true }, select: { url: true } } } } },
    orderBy: { createdAt: "desc" },
  });
}

/* ==================== CUENTA ==================== */

/** Actualizar datos personales del usuario autenticado */
async function updateProfile(userId, { name, phone }) {
  const data = {};
  if (name !== undefined) data.name = name.trim();
  if (phone !== undefined) data.phone = phone.trim() || null;

  return await prisma.user.update({
    where: { id: userId },
    data,
    select: { id: true, name: true, email: true, phone: true, role: true },
  });
}

/**
 * Cambiar contraseña verificando la actual. Se cierran todas las sesiones
 * (refresh tokens) para que las demás dispositivos tengan que volver a entrar.
 */
async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, password: true, provider: true },
  });

  if (!user || !user.password) {
    const error = new Error("Esta cuenta no tiene contraseña local");
    error.statusCode = 400;
    throw error;
  }

  const isValid = await bcrypt.compare(currentPassword, user.password);
  if (!isValid) {
    const error = new Error("La contraseña actual es incorrecta");
    error.statusCode = 400;
    throw error;
  }

  const hashed = await bcrypt.hash(newPassword, 10);

  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { password: hashed } }),
    prisma.refreshToken.deleteMany({ where: { userId } }),
  ]);

  return { ok: true };
}

export {
  // Cuenta
  updateProfile,
  changePassword,
  // Direcciones
  listAddresses,
  getAddressById,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  // Pedidos
  listOrders,
  getOrderById,
  // Checkout
  createOrderFromCart,
  // Favoritos
  listFavorites,
  addFavorite,
  removeFavorite,
  isFavorite,
  // Reseñas
  upsertReview,
  listMyReviews,
};
