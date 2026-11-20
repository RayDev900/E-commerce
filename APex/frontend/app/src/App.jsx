import { useEffect, useMemo, useState } from "react"
import './App.css'
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom"
import Navbar from "./components/Navbar"
import InfiniteS from "./components/InfiniteS"
import Hero from "./pages/landing/Hero"
import Category from "./pages/landing/Category"
import ProductSection, { SkeletonCard } from "./pages/landing/ProductSection"
import CatalogoPage from "./pages/catalogo"
import ProductoDetallePage from "./components/ProductDetail"
import Ofertas from "./pages/landing/Ofertas.jsx"
import Contacto from "./pages/landing/Contacto"
import Footer from "./pages/landing/Footer"
import { TerminosPage, PrivacidadPage } from "./pages/legal/LegalPages.jsx"
import Login from "./pages/auth/Login"
import Register from "./pages/auth/Register"
import RecuperarPage from "./pages/auth/RecuperarPage"
import AuthLayout from "./pages/auth/Authlayout"
import PerfilPage from "./pages/PerfilPage"
import CarritoPage from "./pages/carrito/CarritoPage"
import CheckoutPage from "./pages/checkout/CheckoutPage"
import { DashboardPage } from "./pages/admin/DashboardPage"
import { AdminUsuarios } from "./pages/admin/AdminUsuarios"
import { AdminProductos } from "./pages/admin/AdminProductos"
import { AdminOrdenes } from "./pages/admin/AdminOrdenes"
import { AdminOrdenDetalle } from "./pages/admin/AdminOrdenDetalle"
import { AdminOrdenNueva } from "./pages/admin/AdminOrdenNueva.jsx"
import { AdminCategorias } from "./pages/admin/AdminCategorias"
import { AdminResenas } from "./pages/admin/AdminResenas"
import { ProductoFormPage } from "./pages/admin/ProductoFormPage"
import { AdminLayout } from "./components/admin/AdminLayout.jsx"
import { useAuth } from "./context/AuthContext.jsx"
import { useFavorites } from "./context/FavoritesContext.jsx"
import { useCart } from "./context/CartContext.jsx"
import { ProtectedRoute } from "./components/ProtectedRoute.jsx"
import { RequireRole } from "./components/admin/RequireRole.jsx"
import { restoreSession } from "./services/auth.service.js"
import { getFeaturedProducts } from "./services/product.service.js"
import { toList } from "./utils/products.js"

function HomePage({ onAddToCart, onToggleWishlist, wishlist }) {
  // Los destacados viven en la BD: se cargan por /api/products/featured.
  const [featured, setFeatured] = useState([])
  const [featuredStatus, setFeaturedStatus] = useState("loading")

  useEffect(() => {
    let ignore = false
    getFeaturedProducts()
      .then((data) => {
        if (ignore) return
        setFeatured(toList(data))
        setFeaturedStatus("ready")
      })
      .catch(() => {
        if (!ignore) setFeaturedStatus("error")
      })
    return () => {
      ignore = true
    }
  }, [])

  return (
    <>
      <InfiniteS />
      <Hero />
      <Category />
      {featuredStatus === "loading" && (
        <section className="bg-surface px-6 py-16 sm:py-20" aria-busy="true">
          <div className="mx-auto max-w-7xl">
            <div className="h-9 w-72 rounded bg-light" />
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          </div>
        </section>
      )}
      {featuredStatus === "ready" && (
        <ProductSection
          products={featured}
          onAddToCart={onAddToCart}
          onToggleWishlist={onToggleWishlist}
          wishlist={wishlist}
        />
      )}
      <Ofertas />
      <Contacto />
      <Footer />
    </>
  )
}

function GoogleAuthCallback() {
  const navigate = useNavigate()
  const { signIn } = useAuth()

  // El backend ya dejó la cookie refreshToken; recuperamos la sesión aquí
  // (AuthProvider también la restaura, pero esto cubre el repintado inmediato)
  useEffect(() => {
    let ignore = false;
    restoreSession()
      .then((data) => {
        if (ignore) return;
        signIn(data);
        navigate("/", { replace: true });
      })
      .catch(() => {
        if (!ignore) navigate("/login?error=session_error", { replace: true });
      });
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AuthLayout aside={{ title: "Un momento más.", text: "Estamos preparando tu sesión de APex." }}>
      <p className="text-center text-sm text-slate-300" role="status">
        Completando inicio de sesión...
      </p>
    </AuthLayout>
  )
}

function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const { signIn, isAuthenticated } = useAuth()
  const { items: wishlist, toggle: toggleWishlist } = useFavorites()
  const wishlistSet = useMemo(() => new Set(wishlist.map((product) => product.id)), [wishlist])
  const { items: cartItems, addItem, removeItem } = useCart()

  // Reproducción de la intención de compra tras iniciar sesión
  useEffect(() => {
    if (!isAuthenticated) return
    try {
      const raw = sessionStorage.getItem("apex:intent:add-to-cart")
      if (!raw) return
      const intent = JSON.parse(raw);
      sessionStorage.removeItem("apex:intent:add-to-cart");
      if (intent?.productId) addItem({ productId: intent.productId, quantity: intent.quantity ?? 1 });
    } catch {
      sessionStorage.removeItem("apex:intent:add-to-cart")
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated])

  const addToCart = (product) => {
    const productId = product?.productId ?? product?.id
    if (!productId) return
    if (!isAuthenticated) {
      // Guardar la intención y llevar a login; al volver se agrega sola
      try {
        sessionStorage.setItem("apex:intent:add-to-cart", JSON.stringify({ productId, quantity: product?.qty ?? 1 }))
      } catch {
        /* almacenamiento no disponible */
      }
      navigate(`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`)
      return
    }
    addItem({ productId, quantity: product?.qty ?? 1 })
  }

  const toggleWishlistItem = (product) => {
    if (product) toggleWishlist(product);
  }

  const removeFromCart = (id) => {
    // id puede ser el productId normalizado del carrito
    if (id) removeItem(id);
  }

  return (
    <>
      {!["/login", "/register", "/auth/callback", "/recuperar"].includes(location.pathname) &&
        !location.pathname.startsWith("/admin") && (
        <Navbar
          cartItems={cartItems}
          onRemoveItem={removeFromCart}
        />
      )}
      <Routes>
        <Route path="/login" element={<Login onAuthenticated={signIn} />} />
        <Route path="/register" element={<Register onAuthenticated={signIn} />} />
        <Route path="/recuperar" element={<RecuperarPage />} />
        <Route path="/auth/callback" element={<GoogleAuthCallback />} />
        <Route path="/contact" element={<><Contacto /><Footer /></>} />
        <Route path="/terminos" element={<TerminosPage />} />
        <Route path="/privacidad" element={<PrivacidadPage />} />
        <Route
          path="/"
          element={
            <HomePage
              onAddToCart={addToCart}
              onToggleWishlist={toggleWishlistItem}
              wishlist={wishlistSet}
            />
          }
        />
        <Route path="/ofertas" element={<Ofertas />} />
        <Route path="/perfil" element={<ProtectedRoute><PerfilPage wishlist={wishlist} onAddToCart={addToCart} onRemoveWishlist={toggleWishlistItem} /></ProtectedRoute>} />
        <Route path="/carrito" element={<ProtectedRoute><CarritoPage /></ProtectedRoute>} />
        <Route path="/checkout" element={<ProtectedRoute><CheckoutPage /></ProtectedRoute>} />
        <Route
          path="/admin"
          element={<RequireRole roles={["ADMIN", "SUPER_ADMIN"]}><AdminLayout /></RequireRole>}
        >
          <Route index element={<DashboardPage />} />
          <Route path="usuarios" element={<AdminUsuarios />} />
          <Route path="productos" element={<AdminProductos />} />
          <Route path="productos/nuevo" element={<ProductoFormPage />} />
          <Route path="productos/:id" element={<ProductoFormPage />} />
          <Route path="ordenes" element={<AdminOrdenes />} />
          <Route path="ordenes/nueva" element={<AdminOrdenNueva />} />
          <Route path="ordenes/:id" element={<AdminOrdenDetalle />} />
          <Route path="categorias" element={<AdminCategorias />} />
          <Route path="resenas" element={<AdminResenas />} />
        </Route>
        <Route path="/favoritos" element={<Navigate to="/perfil?tab=favoritos" replace />} />
        <Route
          path="/catalogo"
          element={
            <CatalogoPage
              onAddToCart={addToCart}
              onToggleWishlist={toggleWishlistItem}
              wishlist={wishlistSet}
            />
          }
        />
        <Route
          path="/producto/:slug"
          element={
            <ProductoDetallePage
              onAddToCart={addToCart}
              onToggleWishlist={toggleWishlistItem}
              wishlist={wishlistSet}
            />
          }
        />
        <Route
          path="*"
          element={
            <HomePage
              onAddToCart={addToCart}
              onToggleWishlist={toggleWishlistItem}
              wishlist={wishlistSet}
            />
          }
        />
      </Routes>
    </>
  )
}

export default App
