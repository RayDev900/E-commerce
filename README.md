# 🛒 APex E-commerce — Tienda Online de Tecnología y Gaming

Tienda en línea de laptops, componentes de PC, periféricos gamer y monitores, construida con **React + Vite + Tailwind CSS** en el frontend y **Express + Prisma + PostgreSQL (Neon)** en el backend. Despliegue en **Vercel** (front) y **Render** (back).

> 🎓 Proyecto académico. Incluye cuentas de demostración con credenciales débiles por diseño intencional. **No usar en producción sin rotar secretos y endurecer la configuración.**

---

## 📋 Índice

- [🚀 Características](#-características)
- [🏗️ Arquitectura y stack](#️-arquitectura-y-stack)
- [📁 Estructura del repositorio](#-estructura-del-repositorio)
- [🔧 Requisitos previos](#-requisitos-previos)
- [💻 Instalación y ejecución local](#-instalación-y-ejecución-local)
- [⚙️ Variables de entorno](#️-variables-de-entorno)
- [🗄️ Base de datos (Prisma + Neon)](#️-base-de-datos-prisma--neon)
- [🔐 Autenticación y sesiones](#-autenticación-y-sesiones)
- [🛣️ Rutas de la API](#️-rutas-de-la-api)
- [☁️ Despliegue (Vercel + Render)](#-despliegue-vercel--render)
- [🛡️ Seguridad](#️-seguridad)
- [👥 Cuentas demo (académico)](#-cuentas-demo-académico)
- [🤝 Contribución](#-contribución)
- [📄 Licencia](#-licencia)

---

## 🚀 Características

- **Catálogo de productos** con categorías, marcas, especificaciones técnicas y filtros.
- **Búsqueda por especificaciones** (JSONB en PostgreSQL).
- **Carrito de compras** con validación de stock en tiempo real.
- **Autenticación JWT** (access token de 15 min + refresh token de 7 días en cookie `httpOnly`).
- **OAuth con Google** (Passport.js).
- **Recuperación de contraseña** mediante tokens de un solo uso (válidos 1 hora).
- **Panel de administración** con roles `CUSTOMER`, `ADMIN` y `SUPER_ADMIN`:
  - Gestión de usuarios, productos, categorías, marcas y reseñas.
  - Gestión de órdenes y pagos simulados.
  - Ajuste de inventario con registro de movimientos de stock.
- **Subida de imágenes de productos** con validación por magic bytes (no solo MIME).
- **Direcciones y órdenes** del usuario autenticado.
- **Reseñas de productos** con verificación de comprador.

---

## 🏗️ Arquitectura y stack

| Capa | Tecnología |
|------|------------|
| Frontend | React 19 + Vite + Tailwind CSS v4 + React Router DOM |
| Backend | Express 5 + Node.js (ESM) |
| Base de datos | PostgreSQL (Neon) + Prisma ORM |
| Autenticación | JWT (access + refresh), bcrypt, Passport.js (Google OAuth) |
| Despliegue Front | Vercel |
| Despliegue Back | Render |
| Validación de entrada | Zod |
| Rate limiting | express-rate-limit |

### Flujo de autenticación

1. El cliente se loguea → el backend devuelve **access token** (en cuerpo, 15 min) y establece **refresh token** en cookie `httpOnly`, `secure`, `sameSite=none` (7 días).
2. Cada petición al API incluye el access token en `Authorization: Bearer`.
3. Si el access token expira (401), el frontend llama a `/auth/refresh` usando la cookie de refresh.
4. Los refresh tokens se almacenan **hasheados (SHA-256)** en la tabla `RefreshToken` de la base de datos.

---

## 📁 Estructura del repositorio

```
APex/
├── backend/                    # API Express + Prisma
│   ├── prisma/
│   │   ├── schema.prisma       # Modelo de datos
│   │   ├── migrations/         # Migraciones SQL
│   │   └── seed*.js            # Seeders (categorías, productos, usuarios demo)
│   ├── src/
│   │   ├── config/             # Prisma client, Passport (Google)
│   │   ├── middleware/         # authenticate, authorize, validate (Zod)
│   │   └── modules/            # auth, products, profile, cart, admin, reviews
│   ├── .env                    # Variables de entorno (NO subir a Git)
│   └── package.json
├── frontend/
│   └── app/                    # Frontend React + Vite
│       ├── src/
│       │   ├── lib/api.js      # Cliente HTTP centralizado (fetch + reintentos)
│       │   ├── services/       # Servicios de API (auth, products, cart, profile, admin)
│       │   ├── pages/          # Páginas (landing, auth, perfil, admin, checkout)
│       │   ├── components/     # Componentes reutilizables y rutas protegidas
│       │   └── context/        # AuthContext, CartContext, FavoritesContext
│       ├── .env                # VITE_API_URL (NO subir a Git)
│       └── package.json
├── docs/                       # Documentación adicional (.docx)
└── README.md
```

---

## 🔧 Requisitos previos

- **Node.js 18+** y **npm**
- Cuenta en **Neon** (o cualquier PostgreSQL) para la base de datos
- Cuenta en **Google Cloud Console** (opcional, para OAuth de Google)
- Cuenta en **Render** (backend) y **Vercel** (frontend) para desplegar

---

## 💻 Instalación y ejecución local

### 1. Clonar el repositorio

```bash
git clone https://github.com/RayDev900/E-commerce.git
cd E-commerce
```

### 2. Backend

```bash
cd APex/backend

# Instalar dependencias
npm install

# Copiar el archivo de entorno de ejemplo y editarlo con tus valores
cp .env.example .env
# Edita .env con tu DATABASE_URL, JWT secrets, GOOGLE_CLIENT_SECRET, etc.

# Generar cliente de Prisma
npx prisma generate

# Ejecutar migraciones
npx prisma migrate deploy

# Sembrar base de datos (crea superadmin y cuentas demo)
npm run db:seed

# Iniciar en modo desarrollo
npm run dev
```

El backend corre por defecto en `http://localhost:4000`.

### 3. Frontend

```bash
cd APex/frontend/app

# Instalar dependencias
npm install

# Copiar el archivo de entorno de ejemplo y editarlo
cp .env.example .env
# Edita .env con VITE_API_URL=http://localhost:4000/api

# Iniciar en modo desarrollo
npm run dev
```

El frontend corre por defecto en `http://localhost:5173`.

---

## ⚙️ Variables de entorno

### Backend (`APex/backend/.env`)

```env
PORT=4000

# JWT (genera valores aleatorios de al menos 64 bytes hexadecimales)
JWT_ACCESS_SECRET=TU_JWT_ACCESS_SECRET
JWT_REFRESH_SECRET=TU_JWT_REFRESH_SECRET

# Google OAuth (obtén credenciales en Google Cloud Console)
GOOGLE_CLIENT_ID=TU_CLIENT_ID.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=TU_CLIENT_SECRET
GOOGLE_CALLBACK_URL=http://localhost:4000/api/auth/google/callback

# Frontend (para redirecciones de OAuth)
CLIENT_URL=http://localhost:5173

# Seed Admin (solo desarrollo/local)
SEED_ADMIN_EMAIL=admin@ejemplo.com
SEED_ADMIN_PASSWORD=CambiarPorContraseñaFuerte123!
SEED_ADMIN_NAME=Super Admin

# Conexión a PostgreSQL (Neon/Supabase)
DATABASE_URL="postgresql://usuario:contraseña@host.neon.tech/db?sslmode=require"
DATABASE_URL_UNPOOLED="postgresql://usuario:contraseña@host.neon.tech/db?sslmode=require"
```

### Frontend (`APex/frontend/app/.env`)

```env
VITE_API_URL=http://localhost:4000/api
```

> ⚠️ **Nunca subas archivos `.env` con valores reales a Git.** Ambos `.gitignore` ya ignoran `.env`. Usa los archivos `.env.example` como plantilla.

---

## 🗄️ Base de datos (Prisma + Neon)

El esquema principal incluye:

- **User** — roles `CUSTOMER`, `ADMIN`, `SUPER_ADMIN`; proveedores `LOCAL`, `GOOGLE`, `GITHUB`.
- **Product** — productos con SKU, precio, especificaciones JSONB, stock, imágenes.
- **Category / Brand** — organización del catálogo.
- **Order / OrderItem / Payment** — órdenes y pagos simulados.
- **Address** — direcciones de envío del usuario.
- **Cart / CartItem** — carrito de compras.
- **Review** — reseñas con verificación de comprador.
- **RefreshToken / PasswordResetToken** — gestión de sesiones y recuperación de contraseña.

Comandos útiles de Prisma:

```bash
npx prisma generate          # Generar cliente Prisma
npx prisma migrate deploy    # Aplicar migraciones en producción
npx prisma db push           # Sincronizar esquema sin migraciones
npx prisma studio            # Interfaz visual para explorar la BD
npm run db:seed              # Sembrar datos de demostración
```

---

## 🔐 Autenticación y sesiones

| Token | Almacenamiento | Expiración | Uso |
|-------|---------------|------------|-----|
| Access token | Memoria JS (frontend) | 15 min | Autorización en peticiones API |
| Refresh token | Cookie `httpOnly`, `secure`, `sameSite=none` | 7 días | Renovar access token |

- Las contraseñas se hashean con **bcrypt** (costo 10).
- Los refresh tokens se almacenan hasheados (SHA-256) en la base de datos.
- El cambio de contraseña invalida todos los refresh tokens activos del usuario.
- Endpoints de auth tienen **rate limiting** (máximo 5–10 intentos por ventana de 15 min).

---

## 🛣️ Rutas de la API (resumen)

### Autenticación (públicas con rate limit)
- `POST /api/auth/register` — registro de usuario
- `POST /api/auth/login` — login (devuelve access token + cookie de refresh)
- `POST /api/auth/refresh` — renovar access token
- `POST /api/auth/logout` — cerrar sesión
- `POST /api/auth/forgot-password` — solicitar recuperación
- `POST /api/auth/reset-password` — restablecer contraseña
- `GET /api/auth/google` — iniciar OAuth Google
- `GET /api/auth/google/callback` — callback de Google

### Productos (públicos de lectura, escritura solo admin)
- `GET /api/products` — listar productos activos
- `GET /api/products/featured` — productos destacados
- `GET /api/products/category/:category` — productos por categoría
- `GET /api/products/slug/:slug` — producto por slug
- `GET /api/products/:productId` — detalle de producto
- `POST /api/products` — crear producto (ADMIN)
- `PUT /api/products/:productId` — actualizar producto (ADMIN)
- `DELETE /api/products/:productId` — eliminar producto (ADMIN)

### Perfil y carrito (requieren autenticación)
- `GET /api/profile/orders` — mis órdenes
- `POST /api/profile/orders` — crear orden desde carrito
- `GET /api/cart` — ver carrito
- `POST /api/cart/items` — agregar al carrito

### Admin (requieren `authenticate` + `authorize("ADMIN", "SUPER_ADMIN")`)
- `GET /api/admin/dashboard/stats` — estadísticas
- `GET /api/admin/users` — listar usuarios
- `POST /api/admin/users` — crear usuario
- `GET /api/admin/products` — productos (incluidos inactivos)
- `GET /api/admin/orders` — todas las órdenes
- `PATCH /api/admin/orders/:id/status` — cambiar estado de orden
- `PATCH /api/admin/orders/:id/payment` — aprobar/rechazar pago (simulado)

---

## ☁️ Despliegue (Vercel + Render)

### Backend en Render

1. Conecta tu repositorio de GitHub a Render.
2. Crea un **Web Service** apuntando a la carpeta `APex/backend`.
3. Comando de build: `npm install && npx prisma generate`
4. Comando de start: `npm start`
5. Agrega todas las variables de entorno en Render (no subas el `.env`).
6. Configura `FRONT_URL` con el dominio de tu frontend en Vercel para que el CORS funcione.

### Frontend en Vercel

1. Conecta tu repositorio de GitHub a Vercel.
2. Configura el directorio raíz como `APex/frontend/app`.
3. Agrega la variable `VITE_API_URL` con la URL de tu backend en Render (terminando en `/api`).
4. Despliega.

---

## 🛡️ Seguridad

Implementado en el repositorio:

- ✅ Archivos `.env` ignorados en Git (`.gitignore` en front y back).
- ✅ Archivos `.env.example` con valores falsos para onboarding.
- ✅ `helmet` para cabeceras de seguridad (CSP, HSTS, `X-Content-Type-Options`, etc.).
- ✅ CORS configurado con orígenes específicos (no `*`).
- ✅ Rate limiting en rutas de autenticación.
- ✅ Contraseñas hasheadas con bcrypt.
- ✅ Refresh tokens en cookies `httpOnly` y almacenados hasheados en BD.
- ✅ Manejo de errores sin expón stack traces al cliente en producción.
- ✅ Source maps deshabilitados en el build de Vite (`build.sourcemap: false`).
- ✅ Validación de entrada con Zod en todas las rutas mutantes.

### Pendiente por rotar (si el repositorio fue expuesto públicamente antes)

Los siguientes secretos estuvieron en el `.env` local o historial antiguo. **Deben rotarse** en sus proveedores externos:

1. `JWT_ACCESS_SECRET` y `JWT_REFRESH_SECRET` (Render → Environment Variables)
2. `GOOGLE_CLIENT_SECRET` (Google Cloud Console)
3. `DATABASE_URL` / `DATABASE_URL_UNPOOLED` (Neon — rotar contraseña de la BD)
4. `SEED_ADMIN_PASSWORD` y cuentas demo `Demo1234!` (base de datos Neon)

Después de rotar, borra las sesiones activas: `DELETE FROM "refresh_tokens";` en Neon y reinicia el backend.

---

## 👥 Cuentas demo (académico)

El seeder crea cuentas de demostración con credenciales débiles por decisión intencional del proyecto académico:

| Correo | Rol | Contraseña |
|--------|-----|------------|
| `demo-admin@apex.com` | ADMIN | `Demo1234!` |
| `demo-super@apex.com` | SUPER_ADMIN | `Demo1234!` |
| `demo-user@apex.com` | CUSTOMER | `Demo1234!` |

> ⚠️ Estas cuentas **no deben usarse en producción**. Si vas a exponer el proyecto en internet real, elimínalas o cámbialas por credenciales fuertes.

---

## 🤝 Contribución

1. Haz un fork del repositorio.
2. Crea una rama: `git checkout -b feature/nombre-de-tu-feature`
3. Commit tus cambios: `git commit -m "feat: descripción"`
4. Push a la rama: `git push origin feature/nombre-de-tu-feature`
5. Abre un Pull Request.

---

## 📄 Licencia

Este proyecto es de carácter académico y se distribuye bajo licencia libre para uso educativo.

---

**Autor:** RayDev900  
**Repositorio:** [https://github.com/RayDev900/E-commerce](https://github.com/RayDev900/E-commerce)