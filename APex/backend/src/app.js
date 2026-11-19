import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";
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

// Carpeta pública de archivos subidos (imágenes de productos)
const uploadsDir = path.resolve(process.cwd(), "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

app.use(express.json());
app.use(cookieParser());
// Las respuestas de la API son dinámicas y personalizadas: nunca cachear ni revalidar
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
// Sin ETags: la revalidación con cuerpo vacío (304) puede dejar el navegador con datos obsoletos
app.disable("etag");
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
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
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error("Error no controlado:", err);
  const status = err.statusCode || err.status || 500;
  const expose = err.expose !== undefined ? err.expose : status < 500;
  res.status(status).json({ message: expose ? err.message : "Error interno del servidor" });
});

export { app };
