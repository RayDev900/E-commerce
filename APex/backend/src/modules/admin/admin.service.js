import bcrypt from "bcrypt";
import { prisma } from "../../config/prisma.js";

/* ==================== DASHBOARD ==================== */

/** Estadísticas globales para el panel de admin */
async function getDashboardStats() {
  const [
    totalUsers,
    totalProducts,
    totalOrders,
    totalCategories,
    ordersByStatus,
    recentOrders,
    totalRevenue,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.product.count(),
    prisma.order.count(),
    prisma.category.count(),
    prisma.order.groupBy({
      by: ["status"],
      _count: { status: true },
    }),
    prisma.order.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        total: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.order.aggregate({
      where: { status: { in: ["PAID", "DELIVERED"] } },
      _sum: { total: true },
    }),
  ]);

  const revenue = totalRevenue._sum.total;
  return {
    totalUsers,
    totalProducts,
    totalOrders,
    totalCategories,
    ordersByStatus,
    recentOrders,
    totalRevenue: revenue !== null
      ? typeof revenue.toNumber === "function"
        ? revenue.toNumber()
        : Number(revenue)
      : 0,
  };
}

/* ==================== USUARIOS ==================== */

/** Listar usuarios con paginación, búsqueda y filtro por rol */
async function getAllUsers({ page = 1, limit = 10, search, role }) {
  const skip = (page - 1) * limit;
  const where = {};

  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
    ];
  }
  if (role) {
    where.role = role;
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        provider: true,
        createdAt: true,
        _count: { select: { orders: true, addresses: true, wishlists: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

/** Detalle de un usuario con sus direcciones, órdenes recientes y favoritos */
async function getUserById(userId) {
  const id = Number.parseInt(userId, 10);
  if (Number.isNaN(id)) return null;
  return await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      provider: true,
      createdAt: true,
      updatedAt: true,
      addresses: {
        orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
      },
      orders: {
        select: {
          id: true,
          orderNumber: true,
          status: true,
          deliveryType: true,
          total: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      },
      wishlists: {
        select: {
          id: true,
          productId: true,
          product: { select: { id: true, name: true, price: true } },
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
  });
}

/** Cambiar el rol de un usuario (nadie puede cambiarse el rol a sí mismo) */
async function updateUserRole(userId, role, changedById) {
  const id = Number.parseInt(userId, 10);
  if (Number.isNaN(id)) {
    const error = new Error("ID de usuario inválido");
    error.statusCode = 400;
    throw error;
  }
  if (changedById !== undefined && Number(changedById) === id) {
    const error = new Error("No puedes cambiar tu propio rol");
    error.statusCode = 400;
    throw error;
  }
  if (role === "SUPER_ADMIN") {
    // Solo SUPER_ADMIN puede otorgar el rol de SUPER_ADMIN
    const requester = await prisma.user.findUnique({ where: { id: Number(changedById) }, select: { role: true } });
    if (requester?.role !== "SUPER_ADMIN") {
      const error = new Error("Solo un SUPER_ADMIN puede otorgar el rol de SUPER_ADMIN");
      error.statusCode = 403;
      throw error;
    }
  }
  return await prisma.user.update({
    where: { id },
    data: { role },
    select: { id: true, name: true, email: true, role: true },
  });
}

/* ==================== PRODUCTOS ==================== */

/** Listar productos para admin (incluye inactivos) con paginación y filtros */
async function getAllProducts({ page = 1, limit = 10, search, isActive, categoryId }) {
  const skip = (page - 1) * limit;
  const where = {};

  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { slug: { contains: search, mode: "insensitive" } },
    ];
  }
  if (isActive !== undefined) {
    where.isActive = isActive === "true" || isActive === true;
  }
  if (categoryId) {
    where.categoryId = categoryId;
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        category: { select: { id: true, name: true } },
        brand: { select: { id: true, name: true } },
        inventory: true,
        images: {
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    products,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

/** Activar o desactivar un producto */
async function toggleProductStatus(productId) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, isActive: true },
  });
  if (!product) return null;

  return await prisma.product.update({
    where: { id: productId },
    data: { isActive: !product.isActive },
    select: { id: true, name: true, isActive: true },
  });
}

/* ==================== ÓRDENES ==================== */

/** Listar todas las órdenes del sistema con paginación y filtros */
async function getAllOrders({ page = 1, limit = 10, status, userId, deliveryType, search }) {
  const skip = (page - 1) * limit;
  const where = {};

  if (status) where.status = status;
  if (userId) where.userId = userId;
  if (deliveryType) where.deliveryType = deliveryType;
  if (search && search.trim()) {
    const s = search.trim();
    const num = Number.parseInt(s, 10);
    where.OR = [
      ...(Number.isNaN(num) ? [] : [{ orderNumber: num }]),
      { user: { name: { contains: s, mode: "insensitive" } } },
      { user: { email: { contains: s, mode: "insensitive" } } },
    ];
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true } },
        address: true,
        items: { include: { product: { select: { id: true, name: true } } } },
        payments: true,
      },
    }),
    prisma.order.count({ where }),
  ]);

  return {
    orders,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

/** Detalle completo de una orden: ítems (con producto), dirección, pagos e historial */
async function getOrderById(orderId) {
  return await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
      address: true,
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              sku: true,
              images: {
                where: { isPrimary: true },
                select: { url: true, altText: true },
              },
            },
          },
          coveredItem: {
            select: { id: true, productName: true, sku: true },
          },
        },
      },
      payments: {
        orderBy: { createdAt: "asc" },
      },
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

/** Cambiar el estado de una orden y registrar en el historial */
async function updateOrderStatus(orderId, status, changedById, note) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, status: true },
  });
  if (!order) return null;

  const fromStatus = order.status;

  return await prisma.$transaction(async (tx) => {
    const updated = await tx.order.update({
      where: { id: orderId },
      data: { status },
      include: {
        user: { select: { id: true, name: true, email: true } },
        address: true,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        fromStatus,
        toStatus: status,
        changedById,
        note,
      },
    });

    return updated;
  });
}

/**
 * Pago simulado: el admin aprueba/rechaza el pago registrado en la orden.
 * Al aprobar, la orden pasa de PENDING a PAID y se deja constancia en el historial.
 */
async function updateOrderPayment(orderId, status, changedById) {
  return await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: { id: true, status: true, payments: { orderBy: { createdAt: "desc" }, take: 1 } },
    });
    if (!order) {
      const error = new Error("Orden no encontrada");
      error.statusCode = 404;
      throw error;
    }
    if (order.payments.length === 0) {
      const error = new Error("La orden no tiene un pago registrado");
      error.statusCode = 404;
      throw error;
    }

    const payment = order.payments[0];
    const paidAt = status === "APPROVED" ? new Date() : null;

    await tx.payment.update({
      where: { id: payment.id },
      data: { status, paidAt },
    });

    if (status === "APPROVED" && order.status === "PENDING") {
      await tx.order.update({ where: { id: orderId }, data: { status: "PAID" } });
      await tx.orderStatusHistory.create({
        data: {
          orderId,
          fromStatus: order.status,
          toStatus: "PAID",
          changedById: changedById ?? null,
          note: "Pago simulado aprobado desde el panel",
        },
      });
    }

    return tx.order.findUnique({
      where: { id: orderId },
      include: { payments: true, statusHistory: { orderBy: { createdAt: "desc" } } },
    });
  });
}

/* ==================== CATEGORÍAS ==================== */

/** Listar todas las categorías con conteo de productos */
async function getAllCategories() {
  return await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { products: true } },
      children: true,
    },
  });
}

/** Crear una categoría */
async function createCategory(data) {
  const { name, slug, parentId, sortOrder, isActive } = data;
  return await prisma.category.create({
    data: {
      name,
      slug,
      parentId,
      sortOrder: sortOrder || 0,
      isActive: isActive !== false,
    },
  });
}

/** Actualizar una categoría */
async function updateCategory(categoryId, data) {
  return await prisma.category.update({
    where: { id: categoryId },
    data,
  });
}

/** Eliminar una categoría (no con productos ni subcategorías asociadas) */
async function deleteCategory(categoryId) {
  const [products, children] = await Promise.all([
    prisma.product.count({ where: { categoryId } }),
    prisma.category.count({ where: { parentId: categoryId } }),
  ]);
  if (products > 0) {
    const error = new Error(`No se puede eliminar: tiene ${products} producto(s). Reasigna o desactiva la categoría en su lugar.`);
    error.statusCode = 409;
    throw error;
  }
  if (children > 0) {
    const error = new Error(`No se puede eliminar: tiene ${children} subcategoría(s).`);
    error.statusCode = 409;
    throw error;
  }
  try {
    return await prisma.category.delete({ where: { id: categoryId } });
  } catch (error) {
    if (error.code === "P2025") {
      const err = new Error("Categoría no encontrada");
      err.statusCode = 404;
      throw err;
    }
    throw error;
  }
}

/* ==================== INVENTARIO ==================== */

/**
 * Ajustar inventario de un producto (cantidad / stock mínimo).
 * Registra un StockMovement ADJUSTMENT con la diferencia cuando cambia la cantidad.
 */
async function updateProductInventory(productId, { quantity, minStock, note }, changedById) {
  return await prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({
      where: { id: productId },
      select: { id: true, name: true },
    });
    if (!product) {
      const error = new Error("Producto no encontrado");
      error.statusCode = 404;
      throw error;
    }

    const existing = await tx.inventory.findUnique({ where: { productId } });
    const prevQty = existing ? existing.quantity : 0;

    const data = {};
    if (quantity !== undefined) data.quantity = quantity;
    if (minStock !== undefined) data.minStock = minStock;

    const updated = existing
      ? await tx.inventory.update({ where: { productId }, data })
      : await tx.inventory.create({
          data: { productId, quantity: quantity ?? 0, minStock: minStock ?? 0 },
        });

    if (quantity !== undefined && quantity !== prevQty) {
      await tx.stockMovement.create({
        data: {
          productId,
          type: "ADJUSTMENT",
          quantity: quantity - prevQty,
          createdById: changedById ?? null,
          note: note || `Ajuste manual de inventario (${prevQty} → ${quantity})`,
        },
      });
    }

    return updated;
  });
}

/* ==================== MARCAS Y ATRIBUTOS ==================== */

/** Listar marcas (para selects del panel) */
async function getAllBrands() {
  return await prisma.brand.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });
}

/** Atributos de una categoría (para sugerencias al editar specs) */
async function getCategoryAttributes(categoryId) {
  return await prisma.categoryAttribute.findMany({
    where: { categoryId },
    orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
  });
}

/** Eliminar una reseña */
async function deleteReview(reviewId) {
  const review = await prisma.review.findUnique({ where: { id: reviewId }, select: { id: true } });
  if (!review) return null;
  await prisma.review.delete({ where: { id: reviewId } });
  return review;
}

/* ==================== USUARIOS: CREAR / ELIMINAR ==================== */

/** Crear un usuario desde el panel (solo admins; SUPER_ADMIN para roles elevados) */
async function createUserAdmin({ name, email, password, role }, creatorRole) {
  if (role === "SUPER_ADMIN" && creatorRole !== "SUPER_ADMIN") {
    const error = new Error("Solo un SUPER_ADMIN puede crear otro SUPER_ADMIN");
    error.statusCode = 403;
    throw error;
  }

  const hashed = await bcrypt.hash(password, 10);
  try {
    return await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password: hashed,
        role: role ?? "CUSTOMER",
        provider: "LOCAL",
      },
      select: { id: true, name: true, email: true, role: true, provider: true, createdAt: true },
    });
  } catch (error) {
    if (error.code === "P2002") {
      const err = new Error("Ya existe una cuenta con ese correo");
      err.statusCode = 409;
      throw err;
    }
    throw error;
  }
}

/** Eliminar un usuario (no a sí mismo; no con órdenes asociadas; SUPER_ADMIN solo por SUPER_ADMIN) */
async function deleteUserAdmin(userId, { requesterId, requesterRole }) {
  const id = Number.parseInt(userId, 10);
  if (Number.isNaN(id)) {
    const error = new Error("ID de usuario inválido");
    error.statusCode = 400;
    throw error;
  }

  const user = await prisma.user.findUnique({
    where: { id },
    include: { _count: { select: { orders: true } } },
  });
  if (!user) {
    const error = new Error("Usuario no encontrado");
    error.statusCode = 404;
    throw error;
  }
  if (user.id === Number(requesterId)) {
    const error = new Error("No puedes eliminar tu propia cuenta");
    error.statusCode = 400;
    throw error;
  }
  if (user.role === "SUPER_ADMIN" && requesterRole !== "SUPER_ADMIN") {
    const error = new Error("Solo un SUPER_ADMIN puede eliminar a otro SUPER_ADMIN");
    error.statusCode = 403;
    throw error;
  }
  if (user._count.orders > 0) {
    const error = new Error(`No se puede eliminar: tiene ${user._count.orders} orden(es) asociadas. Cambia su rol en su lugar.`);
    error.statusCode = 409;
    throw error;
  }

  await prisma.user.delete({ where: { id } });
  return { id: user.id, email: user.email };
}

/* ==================== ÓRDENES: CREAR DESDE EL PANEL ==================== */

/**
 * Crear una orden manual desde el panel (venta en tienda / por teléfono).
 * Valida stock y marca vendida; descuenta inventario y registra SALE_STORE + historial.
 */
async function createOrderAdmin({ userId, deliveryType = "PICKUP", addressId, items, notes, paymentMethod = "CASH", status = "PENDING" }, adminId) {
  if (deliveryType === "DELIVERY" && !addressId) {
    const error = new Error("Para entrega a domicilio selecciona una dirección del cliente");
    error.statusCode = 400;
    throw error;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true },
  });
  if (!user) {
    const error = new Error("Cliente no encontrado");
    error.statusCode = 404;
    throw error;
  }

  if (addressId) {
    const address = await prisma.address.findFirst({ where: { id: addressId, userId } });
    if (!address) {
      const error = new Error("La dirección no pertenece al cliente seleccionado");
      error.statusCode = 400;
      throw error;
    }
  }

  const productIds = [...new Set(items.map((i) => i.productId))];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    include: { inventory: true },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  let subtotal = 0;
  const orderItemsData = [];
  for (const item of items) {
    const product = byId.get(item.productId);
    if (!product) {
      const error = new Error("Un producto de la lista ya no existe");
      error.statusCode = 400;
      throw error;
    }
    if (!product.isActive) {
      const error = new Error(`El producto ${product.name} no está disponible`);
      error.statusCode = 400;
      throw error;
    }
    const available = product.inventory ? product.inventory.quantity - product.inventory.reserved : 0;
    if (item.quantity > available) {
      const error = new Error(`Stock insuficiente para ${product.name}. Disponible: ${available}`);
      error.statusCode = 400;
      throw error;
    }
    const unitPrice = Number(product.price);
    subtotal += unitPrice * item.quantity;
    orderItemsData.push({
      productId: product.id,
      quantity: item.quantity,
      unitPrice: product.price,
      totalPrice: unitPrice * item.quantity,
      productName: product.name,
      sku: product.sku,
    });
  }

  const shippingCost = 0;
  const tax = 0;
  const total = subtotal + shippingCost + tax;
  const isPaid = status === "PAID";

  return await prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        userId,
        deliveryType,
        addressId: deliveryType === "DELIVERY" ? addressId : null,
        subtotal,
        shippingCost,
        tax,
        total,
        notes: notes?.trim() || null,
        status,
        items: { create: orderItemsData },
        payments: {
          create: {
            method: paymentMethod,
            status: isPaid ? "APPROVED" : "PENDING",
            amount: total,
            currency: "DOP",
            paidAt: isPaid ? new Date() : null,
          },
        },
        statusHistory: {
          create: {
            toStatus: status,
            changedById: adminId ?? null,
            note: "Orden creada desde el panel de administración",
          },
        },
      },
      include: {
        items: { include: { product: { select: { id: true, name: true, slug: true } } } },
        address: true,
        payments: true,
        statusHistory: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });

    for (const item of items) {
      await tx.inventory.update({
        where: { productId: item.productId },
        data: { quantity: { decrement: item.quantity } },
      });
      await tx.stockMovement.create({
        data: {
          productId: item.productId,
          type: "SALE_STORE",
          quantity: -item.quantity,
          orderId: order.id,
          createdById: adminId ?? null,
          note: `Venta en tienda, orden ${order.orderNumber}`,
        },
      });
    }

    return order;
  });
}

/* ==================== RESEÑAS ==================== */

/** Listar reseñas con paginación y filtro de aprobación/búsqueda */
async function getAllReviews({ page = 1, limit = 10, isApproved, search }) {
  const skip = (page - 1) * limit;
  const where = {};

  if (isApproved !== undefined) {
    where.isApproved = isApproved === "true" || isApproved === true;
  }
  if (search && search.trim()) {
    const s = search.trim();
    where.OR = [
      { title: { contains: s, mode: "insensitive" } },
      { comment: { contains: s, mode: "insensitive" } },
      { user: { name: { contains: s, mode: "insensitive" } } },
      { user: { email: { contains: s, mode: "insensitive" } } },
      { product: { name: { contains: s, mode: "insensitive" } } },
    ];
  }

  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true } },
        product: { select: { id: true, name: true } },
      },
    }),
    prisma.review.count({ where }),
  ]);

  return {
    reviews,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

/** Aprobar o rechazar una reseña */
async function approveReview(reviewId, isApproved) {
  return await prisma.review.update({
    where: { id: reviewId },
    data: { isApproved },
    select: { id: true, title: true, isApproved: true },
  });
}

export {
  // Dashboard
  getDashboardStats,
  // Usuarios
  getAllUsers,
  getUserById,
  updateUserRole,
  // Productos
  getAllProducts,
  toggleProductStatus,
  // Órdenes
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  createOrderAdmin,
  updateOrderPayment,
  // Usuarios: crear / eliminar
  createUserAdmin,
  deleteUserAdmin,
  // Inventario
  updateProductInventory,
  // Marcas y atributos
  getAllBrands,
  getCategoryAttributes,
  // Categorías
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  // Reseñas
  getAllReviews,
  approveReview,
  deleteReview,
};
