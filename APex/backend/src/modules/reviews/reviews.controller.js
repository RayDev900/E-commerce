import { prisma } from "../../config/prisma.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Estadísticas e items aprobados de un producto */
async function getProductReviews(req, res) {
  const { productId } = req.params;
  if (!UUID_RE.test(productId)) {
    return res.status(400).json({ message: "ID de producto inválido" });
  }

  try {
    const [aggregate, items] = await Promise.all([
      prisma.review.aggregate({
        where: { productId, isApproved: true },
        _avg: { rating: true },
        _count: { rating: true },
      }),
      prisma.review.findMany({
        where: { productId, isApproved: true },
        select: {
          id: true,
          rating: true,
          title: true,
          comment: true,
          isVerifiedBuyer: true,
          createdAt: true,
          user: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
    ]);

    return res.status(200).json({
      average: aggregate._avg.rating ?? 0,
      count: aggregate._count.rating ?? 0,
      items,
    });
  } catch (error) {
    console.error("Error al obtener reseñas del producto:", error);
    return res.status(500).json({ message: "Error al obtener reseñas", error: error.message });
  }
}

export { getProductReviews };
