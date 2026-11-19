import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export function RequireRole({ roles, children }) {
  const { user, status } = useAuth();
  const { pathname } = useLocation();

  if (status === "loading") {
    return null;
  }

  if (!user) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(pathname)}`} replace />;
  }

  const allowed = ["ADMIN", "SUPER_ADMIN"];
  if (!allowed.some((r) => roles.includes(r))) {
    return <Navigate to="/" replace />;
  }

  return children;
}
