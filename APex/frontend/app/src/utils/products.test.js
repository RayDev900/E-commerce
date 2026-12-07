import { describe, it, expect } from "vitest";
import { normalize, resolveImageUrl, toList, fmt, toneFor } from "./products.js";

describe("utils/products", () => {
  it("normalize convierte specs, stock e imagen de la API", () => {
    const product = normalize({
      id: "abc",
      name: "Laptop Gamer",
      price: "1200.50",
      comparePrice: "1500",
      category: { id: "cat-1", name: "Laptops", slug: "laptops" },
      inventory: { quantity: 10, reserved: 3 },
      specs: { procesador: "i7", ram: "16GB" },
      images: [{ url: "https://ejemplo.com/img.jpg" }],
    });

    expect(product.price).toBe(1200.5);
    expect(product.oldPrice).toBe(1500);
    expect(product.stock).toBe(7);
    expect(product.categorySlug).toBe("laptops");
    expect(product.specs).toEqual([
      ["procesador", "i7"],
      ["ram", "16GB"],
    ]);
    expect(product.image).toBe("https://ejemplo.com/img.jpg");
  });

  it("resolveImageUrl respeta URLs absolutas y resuelve rutas /uploads", () => {
    expect(resolveImageUrl(null)).toBeNull();
    expect(resolveImageUrl("https://cdn.ejemplo.com/a.png")).toBe("https://cdn.ejemplo.com/a.png");
    expect(resolveImageUrl("data:image/png;base64,AAA")).toBe("data:image/png;base64,AAA");
    expect(resolveImageUrl("/uploads/products/x.webp")).toMatch(/\/uploads\/products\/x\.webp$/);
  });

  it("toList acepta array, {products} y {data}", () => {
    const raw = { id: "1", name: "Mouse", price: 10, specs: {} };
    expect(toList([raw])).toHaveLength(1);
    expect(toList({ products: [raw] })).toHaveLength(1);
    expect(toList({ data: [raw] })).toHaveLength(1);
    expect(toList({})).toEqual([]);
  });

  it("fmt y toneFor son deterministas", () => {
    expect(fmt(1234)).toMatch(/1[,.]?234/);
    expect(toneFor("laptops")).toBe(toneFor("laptops"));
  });
});
