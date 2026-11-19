import { prisma } from "../../config/prisma.js";

/** Obtener o crear el carrito del usuario autenticado */
async function getOrCreateCart(userId) {
  let cart = await prisma.cart.findUnique({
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
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!cart) {
    cart = await prisma.cart.create({
      data: { userId },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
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
          orderBy: { createdAt: "asc" },
        },
      },
    });
  }

  return cart;
}

/** Obtener el carrito del usuario con sus items */
async function getCart(userId) {
  return await prisma.cart.findUnique({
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
        orderBy: { createdAt: "asc" },
      },
    },
  });
}

/** Agregar un producto al carrito (o actualizar cantidad si ya existe) */
async function addItemToCart(userId, productId, quantity) {
  if (quantity < 1) {
    const error = new Error("La cantidad debe ser al menos 1");
    error.statusCode = 400;
    throw error;
  }

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, name: true, isActive: true, inventory: true },
  });

  if (!product) {
    const error = new Error("Producto no encontrado");
    error.statusCode = 404;
    throw error;
  }

  if (!product.isActive) {
    const error = new Error("El producto no está disponible");
    error.statusCode = 400;
    throw error;
  }

  const availableStock = product.inventory
    ? product.inventory.quantity - product.inventory.reserved
    : 0;

  const cart = await getOrCreateCart(userId);

  const existingItem = cart.items.find((item) => item.productId === productId);
  const newTotalQuantity = existingItem ? existingItem.quantity + quantity : quantity;

  if (newTotalQuantity > availableStock) {
    const error = new Error(`Stock insuficiente. Disponible: ${availableStock}`);
    error.statusCode = 400;
    throw error;
  }

  return await prisma.$transaction(async (tx) => {
    let item;

    if (existingItem) {
      item = await tx.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: newTotalQuantity },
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
    } else {
      item = await tx.cartItem.create({
        data: {
          cartId: cart.id,
          productId,
          quantity,
        },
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

    const updatedCart = await tx.cart.findUnique({
      where: { id: cart.id },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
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
          orderBy: { createdAt: "asc" },
        },
      },
    });

    return { item, cart: updatedCart };
  });
}

/** Actualizar la cantidad de un item en el carrito */
async function updateCartItem(userId, productId, quantity) {
  if (quantity < 1) {
    const error = new Error("La cantidad debe ser al menos 1");
    error.statusCode = 400;
    throw error;
  }

  const cart = await getOrCreateCart(userId);

  const existingItem = cart.items.find((item) => item.productId === productId);
  if (!existingItem) {
    const error = new Error("El producto no está en el carrito");
    error.statusCode = 404;
    throw error;
  }

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, name: true, inventory: true },
  });

  const availableStock = product.inventory
    ? product.inventory.quantity - product.inventory.reserved
    : 0;

  if (quantity > availableStock) {
    const error = new Error(`Stock insuficiente. Disponible: ${availableStock}`);
    error.statusCode = 400;
    throw error;
  }

  return await prisma.cartItem.update({
    where: { id: existingItem.id },
    data: { quantity },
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

/** Remover un producto del carrito */
async function removeCartItem(userId, productId) {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!cart) {
    return null;
  }

  return await prisma.cartItem.delete({
    where: {
      cartId_productId: {
        cartId: cart.id,
        productId,
      },
    },
  });
}

/** Limpiar todo el carrito del usuario */
async function clearCart(userId) {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!cart) {
    return null;
  }

  return await prisma.cartItem.deleteMany({
    where: { cartId: cart.id },
  });
}

/** Calcular resumen del carrito (subtotal, cantidad total, items) */
async function getCartSummary(userId) {
  const cart = await getCart(userId);

  if (!cart || cart.items.length === 0) {
    return {
      itemCount: 0,
      subtotal: 0,
      items: [],
    };
  }

  const itemCount = cart.items.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cart.items.reduce(
    (acc, item) => acc + Number(item.product.price) * item.quantity,
    0
  );

  return {
    itemCount,
    subtotal,
    items: cart.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.product.name,
      productSlug: item.product.slug,
      price: item.product.price,
      quantity: item.quantity,
      total: Number(item.product.price) * item.quantity,
      image: item.product.images[0]?.url || null,
      isActive: item.product.isActive,
      stock: item.product.inventory
        ? item.product.inventory.quantity - item.product.inventory.reserved
        : 0,
    })),
  };
}

export {
  getOrCreateCart,
  getCart,
  addItemToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
  getCartSummary,
};
