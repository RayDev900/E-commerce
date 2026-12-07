import { Router } from "express";
import passport from "passport";
import { z } from "zod";

import rateLimit from "express-rate-limit";
import {
  registerController,
  loginController,
  refreshController,
  logoutController,
  googleCallbackController,
  forgotPasswordController,
  resetPasswordController,
} from "./auth.controller.js";
import { validate } from "../../middleware/validate.js";

const authRouter = Router();

const registerSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres"),
});

const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    message: "Demasiados intentos, inténtalo de nuevo más tarde",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: {
    message: "Demasiadas solicitudes de renovación, inténtalo de nuevo más tarde",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

authRouter.post(
  "/register",
  authLimiter,
  validate(registerSchema),
  registerController
);

authRouter.post("/login", authLimiter, validate(loginSchema), loginController);

authRouter.post("/refresh", refreshLimiter, refreshController);

authRouter.post("/logout", logoutController);

const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { message: "Demasiados intentos, inténtalo de nuevo más tarde" },
  standardHeaders: true,
  legacyHeaders: false,
});

const forgotSchema = z.object({
  email: z.string().email("Email inválido"),
});

const resetSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
});

authRouter.post("/forgot-password", passwordLimiter, validate(forgotSchema), forgotPasswordController);
authRouter.post("/reset-password", passwordLimiter, validate(resetSchema), resetPasswordController);

const googleOAuthConfigured = () =>
  Boolean((typeof passport._strategy === "function" && passport._strategy("google")) || passport._strategies?.google);

authRouter.get("/google", (req, res, next) => {
  if (!googleOAuthConfigured()) {
    return res.redirect(`${process.env.CLIENT_URL || "http://localhost:5173"}/login?error=google_not_configured`);
  }
  return passport.authenticate("google", { scope: ["profile", "email"] })(req, res, next);
});

authRouter.get("/google/callback", googleCallbackController);

export { authRouter };
