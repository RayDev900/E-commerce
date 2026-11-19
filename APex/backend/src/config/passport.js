import dotenv from "dotenv";
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";

dotenv.config();

const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_CALLBACK_URL } = process.env;

// Sin credenciales configuradas el servidor no debe caerse: se omite la estrategia
// y /auth/google devolverá un error controlado.
if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET && GOOGLE_CALLBACK_URL) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: GOOGLE_CLIENT_ID,
        clientSecret: GOOGLE_CLIENT_SECRET,
        callbackURL: GOOGLE_CALLBACK_URL,
      },
      (accessToken, refreshToken, profile, done) => {
        const email = profile.emails?.[0]?.value;
        const emailVerified = profile._json?.email_verified;

        if (!email) {
          return done(new Error("EMAIL_NOT_AVAILABLE"));
        }

        if (!emailVerified) {
          return done(new Error("EMAIL_NOT_VERIFIED"));
        }

        return done(null, {
          provider: "GOOGLE",
          providerId: profile.id,
          email,
          name: profile.displayName || email,
        });
      }
    )
  );
} else {
  console.warn(
    "⚠️  Google OAuth deshabilitado: faltan GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / GOOGLE_CALLBACK_URL"
  );
}

export { passport };
