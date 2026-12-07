import { useEffect, useMemo, useState } from "react"
import './App.css'
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom"
import Navbar from "./components/Navbar"
import InfiniteS from "./components/InfiniteS"
import Hero from "./pages/landing/Hero"
import Category from "./pages/landing/Category"
import ProductSection from "./pages/landing/ProductSection"
import CatalogoPage from "./pages/catalogo"
import ProductoDetallePage from "./components/ProductDetail"
import Ofertas from "./pages/landing/Ofertas.jsx"
import Contacto from "./pages/landing/Contacto"
import Footer from "./pages/landing/Footer"
import Login from "./pages/auth/Login"
import Register from "./pages/auth/Register"
import AuthLayout from "./pages/auth/Authlayout"
import PerfilPage from "./pages/PerfilPage"
import { useAuth } from "./context/AuthContext.jsx"
import { restoreSession } from "./services/auth.service.js"

function HomePage({ onAddToCart, onToggleWishlist, wishlist }) {
  return (
    <>
      <InfiniteS />
      <Hero />
      <Category />
      <ProductSection
        onAddToCart={onAddToCart}
        onToggleWishlist={onToggleWishlist}
        wishlist={wishlist}
      />
      <Ofertas />
      <Contacto />
      <Footer />
    </>
  )
}

function GoogleAuthCallback() {
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    restoreSession()
      .then(() => {
        if (active) navigate("/", { replace: true })
      })
      .catch(() => {
        if (active) navigate("/login?error=oauth_failed", { replace: true })
      })

    return () => {
      active = false
    }
  }, [navigate])

  return (
    <AuthLayout aside={{ title: "Un momento más.", text: "Estamos preparando tu sesión de APex." }}>
      <p className="text-center text-sm text-slate-300" role="status">
        Completando inicio de sesión...
      </p>
    </AuthLayout>
  )
}

function App() {
  const [cartItems, setCartItems] = useState([])
  const [wishlist, setWishlist] = useState([])
  const location = useLocation()
  const { signIn } = useAuth()
  const wishlistSet = useMemo(() => new Set(wishlist.map((product) => product.id)), [wishlist])

  const addToCart = (product) => {
    const quantity = Number(product.qty) > 0 ? Number(product.qty) : 1
    setCartItems((items) => {
      const existing = items.find((item) => item.id === product.id)
      if (existing) {
        return items.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + quantity } : item
        )
      }
      return [...items, { ...product, qty: quantity }]
    })
  }

  const toggleWishlist = (product, isWished) => {
    setWishlist((items) => {
      if (isWished) {
        if (items.some((item) => item.id === product.id)) return items
        return [...items, product]
      }
      return items.filter((item) => item.id !== product.id)
    })
  }

  const removeFromCart = (id) => {
    setCartItems((items) => items.filter((item) => item.id !== id))
  }

  return (
    <>
      {!["/login", "/register", "/auth/callback"].includes(location.pathname) && (
        <Navbar
          cartItems={cartItems}
          wishlistCount={wishlist.length}
          onRemoveItem={removeFromCart}
        />
      )}
      <Routes>
        <Route path="/login" element={<Login onAuthenticated={signIn} />} />
        <Route path="/register" element={<Register onAuthenticated={signIn} />} />
        <Route path="/auth/callback" element={<GoogleAuthCallback />} />
        <Route
          path="/"
          element={
            <HomePage
              onAddToCart={addToCart}
              onToggleWishlist={toggleWishlist}
              wishlist={wishlistSet}
            />
          }
        />
        <Route path="/ofertas" element={<Ofertas />} />
        <Route path="/perfil" element={<PerfilPage wishlist={wishlist} onAddToCart={addToCart} onRemoveWishlist={(product) => toggleWishlist(product, false)} />} />
        <Route path="/favoritos" element={<Navigate to="/perfil?tab=favoritos" replace />} />
        <Route
          path="/catalogo"
          element={
            <CatalogoPage
              onAddToCart={addToCart}
              onToggleWishlist={toggleWishlist}
              wishlist={wishlistSet}
            />
          }
        />
        <Route
          path="/producto/:slug"
          element={
            <ProductoDetallePage
              onAddToCart={addToCart}
              onToggleWishlist={toggleWishlist}
              wishlist={wishlistSet}
            />
          }
        />
        <Route
          path="*"
          element={
            <HomePage
              onAddToCart={addToCart}
              onToggleWishlist={toggleWishlist}
              wishlist={wishlistSet}
            />
          }
        />
      </Routes>    </>
  )
}

export default App
