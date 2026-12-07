import passport from "passport";
import * as authServices from "./auth.service.js";

// Se resuelve en cada petición: process.env puede cargarse después de importar
// este módulo según el orden de imports de dotenv.
const clientUrl = () => process.env.CLIENT_URL || "http://localhost:5173";

const isProduction = process.env.NODE_ENV === "production";

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  // En producción el front y el API están en dominios distintos: la cookie
  // de refresh debe enviarse cross-site. En local basta con "lax" (redirect de Google).
  sameSite: isProduction ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
};

export const registerController = async (req, res) => {
  try {
    const newUser = await authServices.register(req.body);
    return res.status(201).json({
      message: "usuario creado exitosamente",
      user: newUser,
    });
  } catch (error) {
    return res.status(400).json({
      message: "Error al crear usuario",
      error: error.message,
    });
  }
};

export const loginController = async (req, res) => {
  try {
    const { user, accessToken, refreshToken } = await authServices.login(
      req.body
    );

    res.cookie("refreshToken", refreshToken, cookieOptions);

    return res.status(200).json({
      message: "usuario logueado exitosamente",
      user,
      accessToken,
    });
  } catch (error) {
    return res.status(401).json({
      message: "Credenciales inválidas",
    });
  }
};

export const refreshController = async (req, res) => {
  try {
    const { accessToken } = await authServices.refreshTokenService(
      req.cookies.refreshToken
    );
    return res.status(200).json({ accessToken });
  } catch {
    return res.status(401).json({
      message: "No autorizado",
    });
  }
};

export const logoutController = async (req, res) => {
  await authServices.logoutService(req.cookies.refreshToken);

  res.clearCookie("refreshToken", cookieOptions);

  return res.status(200).json({
    message: "Sesión cerrada",
  });
};

const makeOAuthCallback = (strategyName) => {
  return async (req, res, next) => {
    passport.authenticate(strategyName, { session: false }, async (err, user) => {
      if (err) {
        return res.redirect(
          `${clientUrl()}/login?error=${encodeURIComponent(err.message || "error")}`
        );
      }
      if (!user) {
        return res.redirect(`${clientUrl()}/login?error=auth_failed`);
      }
      try {
        // El callback de Google devuelve el perfil OAuth; hay que persistir/recuperar el usuario en DB
        const dbUser = await authServices.findOrCreateOAuthUser(user);
        if (!dbUser) {
          return res.redirect(`${clientUrl()}/login?error=auth_failed`);
        }
        const { refreshToken } = await authServices.createSession(dbUser);

        res.cookie("refreshToken", refreshToken, cookieOptions);

        return res.redirect(`${clientUrl()}/auth/callback`);
      } catch (err) {
        const code = err?.message === "EMAIL_EXISTS" ? "email_exists" : "session_error";
        return res.redirect(`${clientUrl()}/login?error=${code}`);
      }
    })(req, res, next);
  };
};

export const googleCallbackController = makeOAuthCallback("google");

/* ==================== RECUPERACIÓN DE CONTRASEÑA ==================== */

export const forgotPasswordController = async (req, res) => {
  // Respuesta genérica siempre: no revelamos si el correo existe.
  const generic = { message: "Si el correo existe, enviamos un enlace de recuperación" };
  try {
    const token = await authServices.requestPasswordReset(req.body.email);

    if (token) {
      // Proyecto académico: no hay servicio de correo. Se imprime en consola y
      // se devuelve al cliente sólo fuera de producción para poder probarlo.
      const link = `${clientUrl()}/recuperar?token=${token}`;
      console.log(`🔑 Enlace de recuperación: ${link}`);
      if (process.env.NODE_ENV !== "production") {
        return res.status(200).json({ ...generic, devToken: token });
      }
    }
    return res.status(200).json(generic);
  } catch {
    return res.status(200).json(generic);
  }
};

export const resetPasswordController = async (req, res) => {
  try {
    await authServices.resetPassword(req.body.token, req.body.password);
    return res.status(200).json({ message: "Contraseña actualizada. Ya puedes iniciar sesión." });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};
