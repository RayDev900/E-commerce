# APex E-commerce — Plataforma de Comercio Electrónico

Plataforma de comercio electrónico especializada en tecnología y hardware de cómputo (laptops, componentes de PC, periféricos gamer y monitores). Desarrollada con una arquitectura moderna basada en **React + Vite + Tailwind CSS** en el frontend y **Express + Prisma + PostgreSQL (Neon)** en el backend, con despliegue en **Vercel** y **Render**.

> ⚠️ Nota: Este proyecto tiene fines académicos. Incluye cuentas de demostración con credenciales débiles por diseño intencional. No se recomienda su uso en entornos de producción sin realizar las rotaciones de secretos y el endurecimiento de seguridad indicados en este documento.

---

## Tabla de contenidos

1. [Descripción del proyecto](#descripción-del-proyecto)
2. [Arquitectura y pila tecnológica](#arquitectura-y-pila-tecnológica)
3. [Estructura del repositorio](#estructura-del-repositorio)
4. [Requisitos previos](#requisitos-previos)
5. [Instalación y ejecución en entorno local](#instalación-y-ejecución-en-entorno-local)
6. [Variables de entorno](#variables-de-entorno)
7. [Base de datos (Prisma + PostgreSQL)](#base-de-datos-prisma--postgresql)
8. [Autenticación y gestión de sesiones](#autenticación-y-gestión-de-sesiones)
9. [Endpoints de la API](#endpoints-de-la-api)
10. [Despliegue en producción (Vercel + Render)](#despliegue-en-producción-vercel--render)
11. [Consideraciones de seguridad](#consideraciones-de-seguridad)
12. [Cuentas de demostración (entorno académico)](#cuentas-de-demostración-entorno-académico)
13. [Contribución](#contribución)
14. [Licencia](#licencia)

---

## Descripción del proyecto

APex E-commerce es una tienda en línea que permite a los usuarios navegar por un catálogo de productos tecnológicos, agregar artículos al carrito, realizar pedidos y gestionar su perfil personal. El sistema incluye un panel de administración con control de acceso basado en roles (`CUSTOMER`, `ADMIN`, `SUPER_ADMIN`) para la gestión de usuarios, productos, categorías, marcas, órdenes y reseñas.

Entre sus funcionalidades destacan:

- Catálogo de productos con filtros por categoría, marca y especificaciones técnicas.
- Carrito de compras con validación de stock en tiempo real.
- Autenticación mediante JWT (access token de corta duración y refresh token en cookie `httpOnly`).
- Inicio de sesión con OAuth de Google (Passport.js).
- Recuperación de contraseña mediante tokens de un solo uso con vigencia limitada.
- Panel de administración para gestión de inventario, órdenes, pagos simulados y usuarios.
- Subida de imágenes de productos con validación de integridad mediante magic bytes.
- Registro de movimientos de stock y auditoría de cambios en órdenes.

---

## Arquitectura y pila tecnológica

| Capa | Tecnología | Propósito |
|------|------------|-----------|
| Frontend | React 19, Vite, Tailwind CSS v4, React Router DOM | Interfaz de usuario y navegación del cliente |
| Backend | Express 5, Node.js (ESM) | API REST y lógica de negocio |
| Base de datos | PostgreSQL (Neon), Prisma ORM | Almacenamiento relacional y mapeo objeto-relacional |
| Autenticación | JWT, bcrypt, Passport.js (Google OAuth) | Gestión de identidades y sesiones |
| Validación de entrada | Zod | Esquemas de validación en peticiones entrantes |
| Rate limiting | express-rate-limit | Protección contra fuerza bruta en endpoints sensibles |
| Despliegue Frontend | Vercel | Hospedaje del cliente estático |
| Despliegue Backend | Render | Hospedaje del servidor API |

---

## Estructura del repositorio

```
APex/
├── backend/                          # API REST con Express y Prisma
│   ├── prisma/
│   │   ├── schema.prisma             # Definición del modelo de datos
│   │   ├── migrations/               # Migraciones SQL versionadas
│   │   └── seed*.js                  # Scripts de siembra de datos
│   ├── src/
│   │   ├── config/                   # Configuración de Prisma y Passport
│   │   ├── middleware/               # Autenticación, autorización y validación
│   │   └── modules/                  # Módulos de dominio (auth, products, profile, cart, admin, reviews)
│   ├── .env                          # Variables de entorno (no versionado)
│   └── package.json
├── frontend/
│   └── app/                          # Cliente React con Vite
│       ├── src/
│       │   ├── lib/api.js            # Cliente HTTP centralizado
│       │   ├── services/             # Capa de servicios de la API
│       │   ├── pages/                # Vistas de la aplicación
│       │   ├── components/           # Componentes reutilizables y rutas protegidas
│       │   └── context/              # Contextos de React (auth, carrito, favoritos)
│       ├── .env                      # Variables de entorno (no versionado)
│       └── package.json
├── docs/                             # Documentación complementaria
└── README.md
```

---

## Requisitos previos

- Node.js 18 o superior y npm.
- Cuenta activa en Neon (o proveedor de PostgreSQL compatible).
- Cuenta en Google Cloud Console (opcional, para habilitar el inicio de sesión con Google).
- Cuentas en Render (backend) y Vercel (frontend) para despliegue en producción.

---

## Instalación y ejecución en entorno local

### 1. Clonar el repositorio

```bash
git clone https://github.com/RayDev900/E-commerce.git
cd E-commerce
```

### 2. Configurar el backend

```bash
cd APex/backend

# Instalar dependencias
npm install

# Copiar la plantilla de variables de entorno
cp .env.example .env

# Editar .env con los valores correspondientes (DATABASE_URL, JWT secrets, etc.)

# Generar el cliente de Prisma
npx prisma generate

# Aplicar migraciones de base de datos
npx prisma migrate deploy

# Sembrar datos iniciales (superadmin y cuentas de demostración)
npm run db:seed

# Iniciar el servidor en modo desarrollo
npm run dev
```

El backend estará disponible en `http://localhost:4000`.

### 3. Configurar el frontend

```bash
cd APex/frontend/app

# Instalar dependencias
npm install

# Copiar la plantilla de variables de entorno
cp .env.example .env

# Editar .env con VITE_API_URL=http://localhost:4000/api

# Iniciar el servidor de desarrollo
npm run dev
```

El frontend estará disponible en `http://localhost:5173`.

---

## Variables de entorno

### Backend (`APex/backend/.env`)

```env
PORT=4000

# Secretos JWT (generar valores aleatorios de al menos 64 bytes hexadecimales)
JWT_ACCESS_SECRET=TU_JWT_ACCESS_SECRET
JWT_REFRESH_SECRET=TU_JWT_REFRESH_SECRET

# OAuth de Google (credenciales obtenidas en Google Cloud Console)
GOOGLE_CLIENT_ID=TU_CLIENT_ID.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=TU_CLIENT_SECRET
GOOGLE_CALLBACK_URL=http://localhost:4000/api/auth/google/callback

# URL del frontend (utilizada para redirecciones de OAuth)
CLIENT_URL=http://localhost:5173

# Credenciales del superadministrador inicial (solo entorno local)
SEED_ADMIN_EMAIL=admin@ejemplo.com
SEED_ADMIN_PASSWORD=CambiarPorContraseñaFuerte123!
SEED_ADMIN_NAME=Super Administrador

# Conexión a PostgreSQL (Neon/Supabase)
DATABASE_URL="postgresql://usuario:contraseña@host.neon.tech/db?sslmode=require"
DATABASE_URL_UNPOOLED="postgresql://usuario:contraseña@host.neon.tech/db?sslmode=require"
```

### Frontend (`APex/frontend/app/.env`)

```env
VITE_API_URL=http://localhost:4000/api
```

> **Importante:** Los archivos `.env` no deben subirse al repositorio. Ambos proyectos incluyen un `.gitignore` que los excluye. Utilice los archivos `.env.example` como referencia para configurar su entorno.

---

## Base de datos (Prisma + PostgreSQL)

El modelo de datos incluye las siguientes entidades principales:

- **User** — Usuarios del sistema con roles `CUSTOMER`, `ADMIN`, `SUPER_ADMIN` y proveedores `LOCAL`, `GOOGLE`, `GITHUB`.
- **Product** — Productos con SKU, precio, especificaciones en formato JSONB, stock y relación con imágenes.
- **Category / Brand** — Organización jerárquica del catálogo.
- **Order / OrderItem / Payment** — Órdenes de compra, ítems y registros de pago simulados.
- **Address** — Direcciones de envío asociadas a usuarios.
- **Cart / CartItem** — Carrito de compras por usuario.
- **Review** — Reseñas de productos con verificación de comprador.
- **RefreshToken / PasswordResetToken** — Gestión de sesiones y recuperación de contraseña.

Comandos útiles de Prisma:

```bash
npx prisma generate          # Generar el cliente de Prisma
npx prisma migrate deploy    # Aplicar migraciones en producción
npx prisma db push           # Sincronizar el esquema sin migraciones
npx prisma studio            # Interfaz visual para consultar la base de datos
npm run db:seed              # Cargar datos de demostración
```

---

## Autenticación y gestión de sesiones

La autenticación se basa en un esquema de dos tokens:

| Token | Almacenamiento | Vigencia | Uso |
|-------|---------------|----------|-----|
| Access token | Memoria del cliente (JavaScript) | 15 minutos | Autorización en peticiones a la API |
| Refresh token | Cookie `httpOnly`, `secure`, `sameSite=none` | 7 días | Renovación del access token |

Medidas de seguridad implementadas:

- Las contraseñas de los usuarios se hashean con **bcrypt** (factor de costo 10).
- Los refresh tokens se almacenan hasheados (SHA-256) en la tabla `RefreshToken` de la base de datos.
- El cambio de contraseña invalida todos los refresh tokens activos del usuario.
- Los endpoints de autenticación cuentan con **rate limiting** (máximo 5 a 10 intentos por ventana de 15 minutos).

---

## Endpoints de la API

### Autenticación (públicos, con rate limiting)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/auth/register` | Registro de nuevo usuario |
| POST | `/api/auth/login` | Inicio de sesión (devuelve access token y establece cookie de refresh) |
| POST | `/api/auth/refresh` | Renovación de access token |
| POST | `/api/auth/logout` | Cierre de sesión |
| POST | `/api/auth/forgot-password` | Solicitud de recuperación de contraseña |
| POST | `/api/auth/reset-password` | Restablecimiento de contraseña mediante token |
| GET | `/api/auth/google` | Inicio de flujo de OAuth con Google |
| GET | `/api/auth/google/callback` | Callback de autenticación de Google |

### Productos (lectura pública; escritura restringida a administradores)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/products` | Listar productos activos |
| GET | `/api/products/featured` | Obtener productos destacados |
| GET | `/api/products/category/:category` | Filtrar productos por categoría |
| GET | `/api/products/slug/:slug` | Obtener producto por slug |
| GET | `/api/products/:productId` | Detalle de un producto |
| POST | `/api/products` | Crear producto (rol ADMIN/SUPER_ADMIN) |
| PUT | `/api/products/:productId` | Actualizar producto (rol ADMIN/SUPER_ADMIN) |
| DELETE | `/api/products/:productId` | Eliminar producto (rol ADMIN/SUPER_ADMIN) |

### Perfil y carrito (requieren autenticación)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/profile/orders` | Listar órdenes del usuario autenticado |
| POST | `/api/profile/orders` | Crear orden a partir del carrito |
| GET | `/api/cart` | Obtener contenido del carrito |
| POST | `/api/cart/items` | Agregar producto al carrito |

### Administración (requieren autenticación y rol ADMIN o SUPER_ADMIN)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/admin/dashboard/stats` | Estadísticas del panel de administración |
| GET | `/api/admin/users` | Listar usuarios del sistema |
| POST | `/api/admin/users` | Crear usuario |
| GET | `/api/admin/products` | Listar productos (incluidos inactivos) |
| GET | `/api/admin/orders` | Listar todas las órdenes |
| PATCH | `/api/admin/orders/:id/status` | Actualizar estado de una orden |
| PATCH | `/api/admin/orders/:id/payment` | Aprobar o rechazar pago (simulado) |

---

## Despliegue en producción (Vercel + Render)

### Backend en Render

1. Conecte el repositorio de GitHub a Render.
2. Cree un servicio de tipo **Web Service** apuntando al directorio `APex/backend`.
3. Configure el comando de build: `npm install && npx prisma generate`.
4. Configure el comando de inicio: `npm start`.
5. Agregue todas las variables de entorno en el panel de Render (no suba el archivo `.env`).
6. Defina la variable `FRONT_URL` con el dominio de su frontend en Vercel para que el CORS funcione correctamente.

### Frontend en Vercel

1. Conecte el repositorio de GitHub a Vercel.
2. Configure el directorio raíz del proyecto como `APex/frontend/app`.
3. Agregue la variable de entorno `VITE_API_URL` con la URL de su backend en Render (terminando en `/api`).
4. Ejecute el despliegue.

---

## Consideraciones de seguridad

Se han implementado las siguientes medidas en el código del repositorio:

- Archivos `.env` excluidos del control de versiones mediante `.gitignore` en frontend y backend.
- Plantillas `.env.example` con valores de ejemplo para la configuración inicial.
- Uso de `helmet` para cabeceras de seguridad (CSP, HSTS, `X-Content-Type-Options`, entre otras).
- Configuración de CORS con orígenes específicos (no se permite `*`).
- Rate limiting en endpoints de autenticación.
- Hash de contraseñas con bcrypt.
- Refresh tokens en cookies `httpOnly` y almacenados hasheados en la base de datos.
- Manejo de errores que no expone stack traces ni rutas internas al cliente en producción.
- Source maps deshabilitados en la compilación de Vite (`build.sourcemap: false`).
- Validación de entrada con esquemas Zod en todas las rutas mutantes.

### Rotación de secretos recomendada

Si el repositorio ha estado expuesto públicamente, los siguientes secretos deben considerarse comprometidos y rotarse en sus respectivos proveedores externos:

1. `JWT_ACCESS_SECRET` y `JWT_REFRESH_SECRET` — variables de entorno en Render.
2. `GOOGLE_CLIENT_SECRET` — Google Cloud Console.
3. `DATABASE_URL` y `DATABASE_URL_UNPOOLED` — contraseña de la base de datos en Neon.
4. `SEED_ADMIN_PASSWORD` y contraseñas de cuentas demo — base de datos en Neon.

Después de rotar los secretos, se recomienda invalidar las sesiones activas eliminando los registros de la tabla `refresh_tokens` en la base de datos y reiniciar el servicio backend.

---

## Cuentas de demostración (entorno académico)

El script de siembra crea cuentas de demostración con credenciales débiles por decisión intencional del proyecto académico:

| Correo electrónico | Rol | Contraseña |
|--------------------|-----|------------|
| `demo-admin@apex.com` | ADMIN | `Demo1234!` |
| `demo-super@apex.com` | SUPER_ADMIN | `Demo1234!` |
| `demo-user@apex.com` | CUSTOMER | `Demo1234!` |

> **Advertencia:** Estas cuentas no son aptas para entornos de producción. Si se expone el proyecto en internet, se deben eliminar o reemplazar por credenciales seguras.

---

## Contribución

1. Realice un fork del repositorio.
2. Cree una rama para su funcionalidad: `git checkout -b feature/nombre-de-la-funcionalidad`.
3. Confirme sus cambios: `git commit -m "feat: descripción del cambio"`.
4. Envíe su rama: `git push origin feature/nombre-de-la-funcionalidad`.
5. Abra un Pull Request para revisión.

---

## Licencia

Este proyecto se distribuye con fines educativos y académicos.

---

**Autor:** RayDev900  
**Repositorio:** [https://github.com/RayDev900/E-commerce](https://github.com/RayDev900/E-commerce)