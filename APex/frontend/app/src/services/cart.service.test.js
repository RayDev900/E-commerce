import { describe, it, expect } from "vitest";
import { normalizeCart, normalizeCartItem } from "./cart.service.js";

const item = {
  productId: "p-1",
  quantity: 2,
  product: {
    name: "Teclado",
    slug: "teclado",
    price: "100",
    images: [{ url: "/uploads/products/a.webp" }],
    inventory: { quantity: 5, reserved: 1 },
  },
};

describe("cart.service", () => {
  it("normalizeCartItem calcula stock disponible", () => {
    const result = normalizeCartItem(item);
    expect(result.id).toBe("p-1");
    expect(result.qty).toBe(2);
    expect(result.price).toBe(100);
    expect(result.stock).toBe(4);
  });

  it("normalizeCart entiende la envoltura { message, data }", () => {
    const result = normalizeCart({ message: "ok", data: { items: [item] } });
    expect(result.items).toHaveLength(1);
    expect(result.itemCount).toBe(2);
    expect(result.subtotal).toBe(200);
  });

  it("normalizeCart devuelve vacío si no hay carrito", () => {
    expect(normalizeCart(null)).toEqual({ items: [], itemCount: 0, subtotal: 0 });
  });
});
