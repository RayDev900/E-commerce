---
name: apex-frontend
description: Desarrolla el dashboard de administración de la tienda APex (React + Vite + Tailwind CSS v4 + react-router-dom + lucide-react) con la misma identidad visual y convenciones del frontend público. Usa esta skill SIEMPRE que el usuario pida construir, extender, conectar o revisar cualquier parte del panel admin: layout con sidebar, dashboard de métricas y gráficas, tablas de datos, CRUD de productos, categorías, pedidos, inventario, usuarios o clientes, formularios de edición, filtros, acciones masivas, confirmaciones, notificaciones, roles y permisos, o rutas /admin. Aplica aunque el usuario no diga "dashboard" (por ejemplo "quiero gestionar los pedidos", "una pantalla para editar productos", "ver las ventas", "panel de inventario").
---

# APex Admin: dashboard de administración

El frontend público de APex ya tiene un lenguaje visual propio. El panel de administración **es la misma marca en modo herramienta de trabajo**: más denso, más sobrio, menos espectáculo, pero con la misma paleta, tipografía, formas y cuidado. Tu trabajo es construir pantallas de admin que parezcan escritas por la misma mano que la tienda, y que sean rápidas de usar.

Si el repositorio tiene `apex-frontend/SKILL.md` o `GUIA-DE-ESTILO-FRONTEND.md`, léelos: definen los tokens y patrones base. Aquí está lo esencial y lo específico del admin.

---

## 1. Cómo trabajar

1. **Mira antes de escribir.** Lee `package.json`, el árbol de `src/`, `index.css` y la pantalla existente más parecida (tienda: `CatalogoPage`, `PerfilPage`; admin: lo que ya exista en `pages/admin/`). Copia su estructura.
2. **Pide el contrato del backend antes de maquetar una pantalla.** Lista los endpoints que necesita (listar, detalle, crear, editar, borrar, cambios de estado) y los campos que devuelve. Si no existen, **propón** un contrato (sección 12) y confírmalo con el usuario. No inventes campos en silencio: cualquier suposición va en un normalizador, en un solo lugar.
3. **Reutiliza antes de crear.** Usa `request` de `apiClient`, `fmt`, `toneFor` y `normalize` de `utils/products.js`, `useAuth`, y los patrones de `PerfilPage` (`TextField`, `Notice`, `EmptyState`, `StatusChip`, `ResourceError`, `useResource`).
4. **Un solo trabajo principal por pantalla.** Lista → tabla. Edición → formulario. Dashboard → KPIs. Decide cuál es antes de maquetar; lo demás se subordina.
5. **Verifica** con `npm run build` (y `npm run lint` si existe) y pasa el checklist de la sección 14.

Reglas de colaboración:
- No cambies diseño de la tienda ni de pantallas existentes salvo que te lo pidan.
- No instales dependencias sin preguntar (sin librerías de gráficas, tablas, formularios ni UI). Se usa React, react-router-dom (>= 6.4) y lucide-react.
- Marca los datos de ejemplo como editables y menciónalos al final.
- Escribe la interfaz en **español (es-DO)**, trato de "tú" (los textos para el equipo pueden ser más directos).

**Seguridad:** el frontend **nunca es la barrera**. Ocultar un botón o proteger una ruta mejora la experiencia; la autorización real vive en el backend (middleware de rol en cada endpoint `/admin`). Si el backend no valida el rol, avísalo.

---

## 2. Estructura y rutas

```
src/
├── components/admin/     NUEVA: piezas reutilizables del panel
│   ├── AdminLayout.jsx   sidebar + topbar + <Outlet />
│   ├── RequireRole.jsx   guardia de ruta por rol
│   ├── PageHeader.jsx    título + descripción + acción principal
│   ├── DataTable.jsx     tabla con orden, selección, paginación
│   ├── StatusBadge.jsx   estados de pedido, stock, rol
│   ├── KpiStrip.jsx / Sparkline.jsx / BarList.jsx   métricas y gráficas en SVG
│   ├── ConfirmDialog.jsx / Drawer.jsx / ToastProvider.jsx
│   └── form/             Field, SelectField, FormSection, SaveBar, KeyValueEditor, ImageUploader
├── pages/admin/
│   ├── DashboardPage.jsx
│   ├── productos/        ProductosAdminPage, ProductoFormPage
│   ├── pedidos/          PedidosAdminPage, PedidoDetalleAdminPage
│   ├── categorias/       …
│   ├── usuarios/         …
│   └── inventario/       …
├── services/admin.js     request de apiClient + BASE '/admin' (+ products.js ya existente)
└── utils/orders.js       STATUS y transiciones de pedido (compartido con el perfil)
```

**Dirección de dependencias:** `utils` ← `context` ← `components` ← `pages`. El admin NO importa de las páginas de la tienda; comparte solo `utils`, `context`, `services` y piezas de `components/`.

Rutas (el admin va **fuera** de `MainLayout`: no lleva el navbar ni el footer de la tienda):

```jsx
<Route path="/admin" element={<RequireRole roles={["admin", "staff"]}><AdminLayout /></RequireRole>}>
  <Route index element={<DashboardPage />} />
  <Route path="productos" element={<ProductosAdminPage />} />
  <Route path="productos/nuevo" element={<ProductoFormPage />} />
  <Route path="productos/:id" element={<ProductoFormPage />} />
  <Route path="pedidos" element={<PedidosAdminPage />} />
  <Route path="pedidos/:id" element={<PedidoDetalleAdminPage />} />
</Route>
```

Guardia de ruta (requiere que `userFrom` en `AuthContext` incluya `role`; si falta, añade `role: raw.role ?? raw.roles?.[0] ?? null`):

```jsx
export default function RequireRole({ roles, children }) {
  const { user, status } = useAuth();
  const { pathname } = useLocation();
  if (status === "loading") return <AdminSkeleton />;
  if (!user) return <Navigate to={`/login?redirect=${encodeURIComponent(pathname)}`} replace />;
  if (!roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}
```

---

## 3. Identidad visual en modo admin

Mismas bases que la tienda, con estos acentos:

- **Marco oscuro, trabajo claro.** Sidebar `bg-dark` (el mismo oscuro del héroe y las ofertas) y área de contenido `bg-light` con tarjetas `bg-surface`. Es la misma alternancia de la marca aplicada al layout.
- **Densidad útil.** Títulos de página `text-2xl sm:text-3xl font-extrabold tracking-tight`; tablas `text-sm`; etiquetas `text-xs text-muted`. Números siempre `tabular-nums`; alineados a la derecha en tablas.
- **Color con función**, igual que en la tienda: `primary` acción principal, `success` activo/entregado/en stock, `warning` pendiente/stock bajo, `danger` error/eliminar/agotado, `sale` descuentos, `accent` y `tech` para énfasis, `gaming`/`eco` como tonos de categoría.
- **Movimiento sobrio y funcional.** Nada de partículas, neón, ventiladores ni contornos grandes decorativos. Solo: hover de filas y tarjetas, drawers y diálogos que entran, toasts, esqueletos, un `count-up` de KPIs al cargar y transiciones de color. Los ventiladores SVG pueden aparecer en estados vacíos y 404.
- **Un momento protagonista por vista:** en el dashboard, la tarjeta KPI principal con su gráfica; en listas, la tabla; en edición, el formulario con su barra de guardado.
- **Lo que no se hace en admin:** degradados de texto, vidrio esmerilado (solo se permite el blur del navbar de la tienda), sombras negras duras, tres tarjetas KPI idénticas en fila, mayúsculas sostenidas, iconos de marcas.

### Tokens (de `index.css`, `@theme static`)

`primary #2563eb` (hover `#1d4ed8`) · `accent #f97316` · `tech #22d3ee` · `dark #0b1020` · `dark-surface #151b2e` · `light #f5f7fa` · `surface #fff` · `border #e2e8f0` · `ink #0f172a` · `muted #64748b` · `success #16a34a` · `warning #eab308` · `danger #dc2626` · `sale #e11d48` · `gaming #7c3aed` · `eco #10b981`.

Contraste sobre relleno: texto blanco sobre `primary`, `gaming`, `sale`, `danger`; `ink` sobre `tech`, `accent`, `eco`, `warning`. Un tono usado como texto sobre blanco se oscurece: `color-mix(in oklab, var(--c) 70%, black)`. Tintes siempre con `color-mix` (fondo `TONO 14%` + white, borde `30%`). Variables en estilos en línea con respaldo: `var(--color-primary, #2563eb)`.

Tipografía **Sora** (`style={{ fontFamily: "'Sora', system-ui, sans-serif" }}` en la raíz del layout; el `@import` va una vez en `AdminLayout`).

Formas: tarjetas y tablas `rounded-2xl border border-border bg-surface`; botones `rounded-lg`; campos `rounded-xl`; badges `rounded-full` (estados) o `rounded-md` (etiquetas); sombras suaves (`shadow-xl shadow-ink/5`).

Capas: sidebar móvil `z-40`, topbar `z-30`, diálogos `z-[80]`, toasts `z-[90]`.

---

## 4. Layout del panel

- **Escritorio (`lg`):** sidebar fija de `16rem` a la izquierda (`bg-dark text-slate-300`), topbar `h-16 bg-surface border-b border-border` y contenido `px-6 py-8` con `max-w-7xl`.
- **Móvil:** la sidebar es un drawer (`z-40`, fondo `bg-black/60`), con botón de menú en la topbar; Esc y clic fuera lo cierran; se bloquea el scroll del `body` y se restaura al cerrar.
- **Sidebar:** logo `AP<span className="text-tech">ex</span>` + etiqueta pequeña "Admin"; grupos de navegación con encabezado `text-xs text-slate-500`; ítem activo con barra de color a la izquierda y fondo `bg-white/5`; pie con avatar, nombre, rol y "Cerrar sesión".
- **Topbar:** migas de pan, búsqueda global opcional (atajo `/`), enlace "Ver tienda" y menú de usuario.

```jsx
// Ítem de navegación de la sidebar
<NavLink to={to} end={end}
  className={({ isActive }) =>
    `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-tech ${
      isActive ? "bg-white/5 text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"
    }`}>
  {({ isActive }) => (<>
    <span className={`absolute inset-y-2 left-0 w-1 rounded-full transition-opacity ${isActive ? "opacity-100" : "opacity-0"}`} style={{ background: tone }} />
    <Icon size={18} /> {label}
  </>)}
</NavLink>
```

Cada sección del menú tiene su tono (igual que las pestañas del perfil): Dashboard `primary`, Pedidos `accent`, Productos `tech`, Categorías `gaming`, Inventario `warning`, Usuarios `eco`. Solo se usa para la barra activa y el icono de las tarjetas de esa sección.

**PageHeader** de cada pantalla: título + barra de acento `h-1 w-12 rounded-full` + una línea de descripción en `text-muted`, y a la derecha la acción principal (`bg-primary rounded-lg`).

---

## 5. Dashboard (métricas)

Orden: encabezado con selector de rango (7 / 30 / 90 días como botones segmentados), KPIs, gráfica de ventas, y dos columnas con "Pedidos recientes" y "Stock bajo".

**KPIs sin tres tarjetas idénticas.** Una tarjeta principal destacada + una tira con divisores:

```jsx
<div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
  {/* Principal: ventas del período, oscura, con sparkline */}
  <section className="rounded-2xl bg-dark-surface p-6 text-white">
    <p className="text-sm text-slate-400">Ventas de los últimos 30 días</p>
    <p className="mt-2 text-4xl font-extrabold tabular-nums">${fmt(total)}</p>
    <DeltaChip value={delta} />   {/* +12 % success / -5 % danger, con texto "vs. período anterior" */}
    <Sparkline values={series} tone="var(--color-tech, #22d3ee)" className="mt-6 h-24" />
  </section>
  {/* Secundarias: una tira con divisores, no tarjetas sueltas */}
  <dl className="grid grid-cols-2 divide-x divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
    {/* Pedidos · Ticket promedio · Clientes nuevos · Por despachar */}
  </dl>
</div>
```

- Cada KPI: valor `text-2xl font-extrabold tabular-nums`, etiqueta `text-xs text-muted`, variación con flecha y color (`success`/`danger`). `count-up` al montar (respeta `prefers-reduced-motion`).
- **Gráficas en SVG propio**, sin librerías: línea/área (ventas en el tiempo), barras horizontales (`BarList` por categoría, con el tono de cada categoría vía `toneFor`). Reglas: `viewBox` fijo con `preserveAspectRatio="none"` solo para el relleno, ejes mínimos, tooltip al pasar el puntero (y con foco de teclado), `role="img"` con `aria-label` que resuma el dato, y una tabla oculta (`sr-only`) o resumen textual para lectores de pantalla.
- Listas cortas ("Pedidos recientes", "Stock bajo", "Más vendidos"): 5 filas, enlace "Ver todo →" al final, cada fila clicable hacia su detalle.
- Estados: esqueleto por tarjeta (misma forma), error por tarjeta con "Reintentar" (un fallo no tumba todo el dashboard; usa `Promise.allSettled`).

```jsx
// Sparkline mínimo
function Sparkline({ values, tone, className }) {
  if (values.length < 2) return null;
  const max = Math.max(...values), min = Math.min(...values), span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * 100, 38 - ((v - min) / span) * 34]);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" className={className} aria-hidden>
      <path d={`${line} L100,40 L0,40 Z`} fill={tone} fillOpacity=".14" />
      <path d={line} fill="none" stroke={tone} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
```

---

## 6. Tablas de datos (el patrón principal)

Estructura estándar de una pantalla de lista: `PageHeader` → barra de filtros → tabla → paginación.

- **Barra de filtros:** búsqueda (`rounded-xl h-11`, atajo `/`), selects (estado, categoría) y chips de filtros activos que se quitan uno a uno, con "Limpiar todo". Botón de acción principal en el `PageHeader`, no en la barra.
- **Estado en la URL** (compartible y sobrevive a recargas): `q`, `estado`, `categoria`, `sort`, `dir`, `page`. Mismo patrón que `CatalogoPage`: un helper `update(patch)` sobre `useSearchParams` que resetea `page` al cambiar un filtro.
- **Paginación del lado del servidor** cuando el backend la ofrezca (`{ items, total, page, pageSize }`); si no, del lado del cliente con la misma interfaz. Pie: "Mostrando 1-20 de 134" + paginador (botones `h-10`, activo `border-ink bg-ink text-white`).

Anatomía de la tabla:

```jsx
<div className="overflow-hidden rounded-2xl border border-border bg-surface">
  <div className="overflow-x-auto">
    <table className="w-full text-left text-sm">
      <thead className="bg-light text-xs font-semibold text-muted">
        <tr>
          <th scope="col" className="w-10 px-4 py-3"><input type="checkbox" aria-label="Seleccionar todo" className="h-4 w-4 rounded accent-primary" /></th>
          <th scope="col" aria-sort={sorted ? (dir === "asc" ? "ascending" : "descending") : "none"} className="px-4 py-3">
            <button className="inline-flex items-center gap-1.5 hover:text-ink">Producto <ArrowUpDown size={14} /></button>
          </th>
          <th scope="col" className="px-4 py-3 text-right">Precio</th>
          <th scope="col" className="px-4 py-3"><span className="sr-only">Acciones</span></th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        <tr className="hover:bg-light/60">{/* celdas px-4 py-3.5; números: text-right tabular-nums */}</tr>
      </tbody>
    </table>
  </div>
</div>
```

- Fila: miniatura `h-10 w-10 rounded-lg bg-light` + nombre `font-semibold` + línea secundaria `text-xs text-muted` (categoría o slug). La celda principal es un enlace al detalle.
- **Acciones por fila:** iconos (`Pencil`, `Trash2`, `Eye`) en botones `h-9 w-9 rounded-lg hover:bg-light` con `aria-label` que incluye el nombre ("Editar Titan Obsidian X"). Eliminar abre `ConfirmDialog`.
- **Acciones masivas:** al seleccionar filas aparece una barra (`bg-ink text-white rounded-xl`) fija sobre la tabla con "N seleccionados" y acciones (cambiar estado, eliminar). Siempre confirma lo destructivo.
- **Estados:** esqueleto con 8 filas (`animate-pulse` en celdas `bg-light`), error con "Reintentar", vacío con icono y CTA ("Crear el primer producto") y, si hay filtros activos, "Quitar filtros".
- **Móvil:** la tabla se desplaza horizontalmente (`overflow-x-auto`) y la primera columna queda `sticky left-0 bg-surface`; para listas muy usadas, alterna a tarjetas apiladas (`md:hidden`).
- Columnas: el texto va alineado a la izquierda; números, importes y cantidades a la derecha con `tabular-nums`; estados como badge.

### Badges de estado

Mismo lenguaje que `StatusChip` del perfil: fondo `color-mix(TONO 14%, white)`, texto oscurecido, punto del color.

| Dominio | Estado → tono |
|---|---|
| Pedido | pendiente `warning` · en preparación `primary` · en camino `accent` · entregado `success` · cancelado `danger` |
| Stock | `> 5` en stock `success` · `1 a 5` "Últimas N" `warning` · `0` agotado `danger` (coincide con la tienda) |
| Producto | activo `success` · borrador `muted` |
| Rol | admin `gaming` · staff `primary` · cliente `muted` |

Define `STATUS` y las transiciones válidas **una sola vez** en `utils/orders.js` y reutilízalas en el perfil y el admin.

---

## 7. Formularios de edición

Pantalla de crear/editar (`ProductoFormPage`): `PageHeader` con "Volver", dos columnas en `lg` (`grid lg:grid-cols-[1fr_20rem] gap-6`): a la izquierda secciones en tarjetas (`FormSection`: título `text-lg font-extrabold` + descripción), a la derecha tarjetas laterales (estado/visibilidad, imagen principal, categoría).

Secciones típicas de producto, alineadas con lo que la tienda ya consume (`normalize` y `normalizeDetail`):
1. **Información:** nombre, slug (se autogenera desde el nombre con una `slugify` que quita tildes, editable, único), descripción.
2. **Precio e inventario:** precio, precio anterior (`compare_price`; el descuento se calcula solo y se muestra como vista previa `-X%`), stock, umbral de stock bajo.
3. **Organización:** categoría (select), estado (activo/borrador).
4. **Imágenes:** subida con vista previa, orden y "principal"; si el backend recibe URLs, un campo de URL con validación.
5. **Especificaciones:** editor clave-valor (`KeyValueEditor`) para `specs` (se usa en chips de la tarjeta y filtros del catálogo; recomienda 3 claves principales primero).
6. **Opciones:** grupos con nombre y valores con recargo (`options: [{ name, values: [{ label, delta }] }]`).

Reglas:
- Campos como en la tienda: etiqueta visible, `rounded-xl h-12`, `focus:border-primary focus:ring-4 focus:ring-primary/15`, error `border-danger/60` + `text-xs text-danger`; `useId`, `noValidate`, validación propia con `touched`.
- **Valida igual que el backend (zod):** mismos mínimos y obligatorios. Si el servidor responde errores por campo (`{ errors: { price: "…" } }`), muéstralos bajo cada campo y lleva el foco al primero con error.
- **Barra de guardado fija** (`SaveBar`, sólida, sin blur): a la izquierda "Cambios sin guardar" (punto `warning`) cuando el formulario está sucio; a la derecha "Cancelar" y "Guardar cambios" (`bg-primary`, con `Loader2` al enviar). Avisa al salir con cambios sin guardar (`useBlocker` si el router lo permite, o `beforeunload`).
- Tras guardar: toast de éxito y redirección a la lista (crear) o permanencia con datos refrescados (editar).
- Los campos numéricos aceptan solo números (`inputMode="decimal"`), formatean con `fmt` al mostrar y envían números, no cadenas.

---

## 8. Pedidos

- **Lista:** filtros por estado (pestañas con conteo: Todos, Pendientes, En preparación, En camino, Entregados, Cancelados), búsqueda por número o cliente, rango de fechas. Columnas: número, fecha, cliente, artículos, total, estado.
- **Detalle** (`PedidoDetalleAdminPage`): cabecera con número, fecha y badge de estado; a la izquierda tarjeta de artículos (tabla con cantidad y subtotal) y **línea de tiempo** del estado (puntos conectados, el actual resaltado con su tono); a la derecha tarjetas de cliente, dirección de envío y resumen de pago.
- **Cambio de estado:** solo muestra las transiciones válidas (`pendiente → en preparación | cancelado`, `en preparación → en camino | cancelado`, `en camino → entregado`, `entregado` y `cancelado` son finales). Cancelar y cualquier paso irreversible piden confirmación. Tras éxito, toast y refresco; si falla, aviso de error sin perder el estado actual (no uses cambios optimistas en acciones destructivas o de dinero).

---

## 9. Inventario, categorías y usuarios

- **Inventario:** tabla enfocada en stock con **edición en línea** (clic en la cantidad → campo numérico → Enter guarda, Esc cancela, con indicador de guardado). Umbrales: `<= 5` warning, `0` danger. Filtro rápido "Solo stock bajo". Muestra un resumen arriba (agotados, stock bajo) como tira con divisores.
- **Categorías:** lista con el tono de cada una (punto de color y selector de tono entre los de la paleta), cantidad de productos y orden. Eliminar una categoría con productos se bloquea con explicación.
- **Usuarios:** tabla con avatar de iniciales (mismo degradado `primary → gaming` del perfil), correo, rol (badge), fecha de alta y estado. Cambiar rol y desactivar piden confirmación; no permitas que un admin se quite su propio rol (deshabilita y explica por qué).

---

## 10. Piezas transversales

**ConfirmDialog** (toda acción destructiva): `role="alertdialog"` + `aria-modal` + `aria-labelledby` + `aria-describedby`; fondo `bg-black/60`; tarjeta `rounded-2xl bg-surface p-6 max-w-md`; título claro ("¿Eliminar Titan Obsidian X?"), consecuencia explícita ("Esta acción no se puede deshacer") y dos botones: "Cancelar" (foco inicial, para no borrar por accidente con Enter) y el destructivo `bg-danger text-white` con el verbo ("Eliminar producto"). Esc y clic en el fondo cancelan. Atrapa el foco dentro y devuélvelo al elemento que lo abrió.

**Toasts** (`ToastProvider` + `useToast()`): esquina inferior derecha, `role="status"` (`role="alert"` para errores), desaparecen a los 4 s (los de error esperan más y permiten cerrar), tono por borde izquierdo (`success`, `danger`, `warning`), máximo 3 visibles, entran con `translateY` corto. Texto concreto: "Producto actualizado", "No se pudo eliminar: tiene pedidos asociados".

**Drawer** lateral (derecha) para ediciones rápidas y detalles ligeros: mismo patrón que los drawers de la tienda (`z-[80]`, bloqueo de scroll, Esc).

**Estados vacíos y errores:** mismos patrones de la tienda (borde punteado + icono en cuadro `bg-light` + CTA; caja `border-danger/30 bg-danger/5` + "Reintentar").

---

## 11. Datos, servicios y estado

- Todas las llamadas pasan por `request` de `services/apiClient.js` (envía el token). `request` debe tolerar respuestas **204 sin cuerpo** (los `DELETE`).
- `services/admin.js` con `const BASE = '/admin'` y funciones por recurso. Para productos reutiliza `createProduct`, `updateProduct`, `deleteProduct` y `getAllProducts` de `services/products.js` (ajusta a rutas `/admin/...` solo si el backend las separa).
- **Normalizadores** en un solo lugar por recurso (`normalizeAdminOrder`, `normalizeUser`, `normalizeStats`); los componentes reciben datos normalizados.
- Patrón de carga que descarta respuestas viejas:

```jsx
useEffect(() => {
  let ignore = false;
  setStatus("loading");
  load(params).then((d) => !ignore && (setData(d), setStatus("ready")))
              .catch((e) => !ignore && (setError(e.message), setStatus("error")));
  return () => { ignore = true; };
}, [paramsKey, reloadKey]);
```

- Tras crear/editar/eliminar, **refresca la lista** (incrementa `reloadKey`) en lugar de parchear estado local, salvo la edición en línea de stock, donde se actualiza la celda y se revierte si falla.
- Dinero: `fmt` (`Intl.NumberFormat("es-DO")`) con `$`. Fechas: `Intl.DateTimeFormat("es-DO", …)`.
- `AuthContext` ya expone `user`; agrega `role` a `userFrom`. El token y el refresh los maneja `apiClient`; ante un 401/403 del backend, muestra un aviso y redirige al login o a "sin permiso".

---

## 12. Contrato de backend propuesto (confírmalo antes de usarlo)

Si el backend aún no lo define, propón esto al usuario y ajusta cuando responda:

```
GET    /admin/stats?range=30d      -> { revenue:{ total, delta, series:[{ date, value }] },
                                       orders:{ total, delta, pending }, avgTicket, newCustomers,
                                       byCategory:[{ category, total }], topProducts:[…], lowStock:[…] }
GET    /admin/orders?status&q&from&to&page&pageSize   -> { items, total, page, pageSize }
GET    /admin/orders/:id           -> pedido con items, cliente, dirección, pago, historial de estados
PATCH  /admin/orders/:id/status    { status }       -> 409 si la transición no es válida
GET    /admin/users?role&q&page    -> { items, total, … }
PATCH  /admin/users/:id            { role?, active? }
GET/POST/PUT/DELETE /admin/categories
POST   /admin/uploads (multipart)  -> { url }
```

Las respuestas de error deben traer `{ error, errors? }` (como ya lee `request`). Todas exigen rol en el middleware. Si el backend usa paginación distinta, adapta el normalizador, no los componentes.

---

## 13. Accesibilidad y movimiento

- Foco visible siempre: `focus-visible:outline-2 focus-visible:outline-offset-2` con `outline-primary` (zona clara) u `outline-tech` (sidebar). Controles de 40 px o más.
- Tablas semánticas (`<table>`, `scope="col"`, `aria-sort`, `<caption className="sr-only">`); iconos de acción con `aria-label` que nombra la fila; checkbox "seleccionar todo" con etiqueta.
- Diálogos y drawers: atrapar y devolver foco, Esc cierra, `aria-modal`. Toasts en región `aria-live`. Estados de carga con `aria-busy` en la región que cambia.
- Atajos: `/` enfoca la búsqueda, `Esc` cierra paneles, `Enter`/`Esc` en la edición en línea.
- Color nunca es el único canal: los badges llevan texto, y las gráficas tienen resumen textual.
- `@media (prefers-reduced-motion: reduce)` apaga todas las animaciones, y el `count-up` consulta `matchMedia`. Prefijo propio para CSS: **`ad-`** (no reutilices los de la tienda: `hp-`, `cat-`, `ps-`, `pr-`, `cf-`, `of-`, `ct-`, `au-`, `cn-`, `ft-`, `pf-`, `nb-`).
- Tailwind v4: `bg-linear-to-r`, opacidad con barra (`bg-white/5`), `@theme static`, sin clases dinámicas tipo `bg-${color}-500` (usa variables CSS `--c`).

---

## 14. Checklist antes de entregar

**Pantalla**
- [ ] Tiene un solo trabajo principal (tabla, formulario o KPIs) y un `PageHeader` con una acción principal.
- [ ] Solo paleta de marca; contraste correcto en badges y rellenos; números con `tabular-nums` y alineados a la derecha en tablas.
- [ ] Sin adornos de la tienda (neón, partículas, contornos grandes, vidrio, degradados de texto).

**Datos y estados**
- [ ] Cargando (esqueleto con la forma final), error (con reintentar), vacío (con acción) y éxito (toast).
- [ ] Filtros, orden y página en la URL; respuestas viejas descartadas; efectos con limpieza.
- [ ] Normalizador único por recurso; contrato del backend confirmado o propuesto al usuario.

**Seguridad y confirmaciones**
- [ ] Ruta protegida con `RequireRole`, y aviso de que el backend debe validar el rol.
- [ ] Toda acción destructiva o irreversible pasa por `ConfirmDialog`; sin cambios optimistas en dinero, estados ni borrados.

**Accesibilidad y código**
- [ ] Etiquetas visibles, `aria-*`, teclado y foco en diálogos; `prefers-reduced-motion` cubierto.
- [ ] Prefijo `ad-` en CSS propio; imports respetan `utils ← context ← components ← pages`; sin dependencias nuevas.
- [ ] `npm run build` sin errores (y `npm run lint`).
- [ ] Datos de ejemplo y suposiciones del backend listados al final de tu respuesta.

---

## 15. Orden sugerido de construcción

1. `RequireRole` + rol en `AuthContext` + `AdminLayout` (sidebar, topbar, rutas vacías).
2. Piezas base: `PageHeader`, `StatusBadge`, `ConfirmDialog`, `ToastProvider`, `DataTable` (con esqueleto, error y vacío).
3. **Productos:** lista (reutiliza el servicio existente) → formulario crear/editar → eliminar con confirmación.
4. **Pedidos:** lista con pestañas por estado → detalle con línea de tiempo y cambio de estado.
5. **Inventario** (edición en línea) y **categorías**.
6. **Usuarios** y roles.
7. **Dashboard** al final: ya habrá datos y componentes (tablas, badges) para reutilizar.
8. Pulido: atajos de teclado, estados vacíos con ventilador SVG, 404 del admin, revisión de accesibilidad.