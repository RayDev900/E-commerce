import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import passport from "passport";
import path from "path";
import fs from "fs";
import "./config/passport.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { productRouter } from "./modules/products/products.routes.js";
import { profileRouter } from "./modules/profile/profile.routes.js";
import { cartRouter } from "./modules/cart/cart.routes.js";
import { adminRouter } from "./modules/admin/admin.routes.js";
import { reviewsRouter } from "./modules/reviews/reviews.routes.js";

dotenv.config();

const app = express();

// Cabeceras de seguridad (Helmet)
app.use(helmet());
app.use(helmet.crossOriginResourcePolicy({ policy: "cross-origin" }));

const isProduction = process.env.NODE_ENV === "production";

// Detrás de Render/Nginx: necesario para respetar X-Forwarded-Proto
// y marcar la cookie de refresh como Secure correctamente.
app.set("trust proxy", 1);

// Carpeta pública de archivos subidos (imágenes de productos)
const uploadsDir = path.resolve(process.cwd(), "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

app.use(express.json());
app.use(cookieParser());

// Orígenes permitidos: FRONT_URL (lista separada por comas) y, en desarrollo, el Vite local.
const VERCEL_PREVIEW_ORIGIN = /^https:\/\/e-commerce-[a-z0-9]+-raydevs-projects-960b1397\.vercel\.app$/;

function allowedOrigins() {
  const origins = String(process.env.FRONT_URL ?? "")
    .split(",")
    .map((url) => url.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  if (process.env.NODE_ENV !== "production") origins.push("http://localhost:5173");
  return origins;
}

// CORS va ANTES de las rutas: el middleware de `cors` responde también al preflight OPTIONS.
app.use(cors({
  origin: (origin, cb) => {
    // curl / healthchecks / same-origin no envían Origin: se permiten.
    if (!origin) return cb(null, true);
    const normalized = origin.replace(/\/+$/, "");
    if (allowedOrigins().includes(normalized) || VERCEL_PREVIEW_ORIGIN.test(normalized)) {
      return cb(null, true);
    }
    // Rechazar sin lanzar: el navegador simplemente no recibe Access-Control-Allow-Origin.
    return cb(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

// Las respuestas de la API son dinámicas y personalizadas: nunca cachear ni revalidar
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
// Sin ETags: la revalidación con cuerpo vacío (304) puede dejar el navegador con datos obsoletos
app.disable("etag");
app.use(passport.initialize());
app.use(
  "/uploads",
  express.static(uploadsDir, {
    maxAge: "7d",
    immutable: true,
  })
);

app.use("/api/auth", authRouter);
app.use("/api/products", productRouter);
app.use("/api/profile", profileRouter);
app.use("/api/cart", cartRouter);
app.use("/api/admin", adminRouter);
app.use("/api/reviews", reviewsRouter);

app.get("/", (req, res) => {
  res.json({ name: "APex API", status: "ok" });
});

// 404 en formato JSON para la API
app.use("/api", (req, res) => {
  res.status(404).json({ message: "Ruta no encontrada" });
});

// Manejador de errores final: siempre JSON, nunca HTML
// En producción no se expone el stack trace ni rutas internas al cliente.
// El error completo solo se loguea con un ID de referencia, sin detalles sensibles.
let errorCounter = 0;
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.statusCode || err.status || 500;
  const expose = err.expose !== undefined ? err.expose : status < 500;
  const message = expose ? err.message : "Error interno del servidor";

  if (!expose) {
    errorCounter += 1;
    const errorId = errorCounter;
    // En producción: loguear solo ID genérico, sin stack ni rutas internas
    console.error(`[Error ${errorId}] ${err.message}`);
  } else {
    console.error("Error controlado:", err.message);
  }

  res.status(status).json({ message });
});

export { app };
