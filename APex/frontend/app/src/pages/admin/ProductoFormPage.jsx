import { useState, useEffect, useCallback, useRef } from "react";
import { ArrowRight, Folder, ShoppingCart, Package, Star, Trash2, ImagePlus, Loader2, Plus, X, Boxes, Factory } from "lucide-react";
import { Link, useParams, useNavigate } from "react-router-dom";

import { PageHeader } from "../../components/admin/PageHeader";
import { useToast } from "../../components/admin/ToastProvider";
import { ConfirmDialog } from "../../components/admin/ConfirmDialog";
import {
  createProduct,
  updateProduct,
  getProductById,
  getAllCategoriesAdmin,
  uploadProductImages,
  deleteProductImage,
  setPrimaryProductImage,
  updateProductImageAlt,
  getBrandsAdmin,
  getCategoryAttributesAdmin,
  updateProductInventory,
} from "../../services/admin.service";
import { resolveImageUrl } from "../../utils/products";

const slugify = (text) =>
  String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

/* Specs <-> filas editables */
const specsToRows = (raw) => {
  let specs = raw;
  if (typeof specs === "string") {
    try { specs = JSON.parse(specs); } catch { return []; }
  }
  if (Array.isArray(specs)) {
    return specs
      .map((s) => ({ id: crypto.randomUUID(), key: String(s?.key ?? s?.name ?? ""), value: s?.value != null ? String(s.value) : "" }))
      .filter((r) => r.key);
  }
  if (specs && typeof specs === "object") {
    return Object.entries(specs).map(([k, v]) => ({ id: crypto.randomUUID(), key: k, value: v != null && typeof v !== "object" ? String(v) : JSON.stringify(v) }));
  }
  return [];
};

const specsFromRows = (rows) => {
  const out = {};
  for (const r of rows) {
    const k = r.key.trim();
    const v = r.value.trim();
    if (!k || v === "") continue;
    if (/^-?\d+(\.\d+)?$/.test(v)) out[k] = Number(v);
    else if (/^(true|false)$/i.test(v)) out[k] = v.toLowerCase() === "true";
    else out[k] = v;
  }
  return out;
};

export function ProductoFormPage() {
  const { toast } = useToast();
  const { id } = useParams();
  const navigate = useNavigate();
  const [isEdit, setIsEdit] = useState(!!id);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [formError, setFormError] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [imageToDelete, setImageToDelete] = useState(null);
  const [altDrafts, setAltDrafts] = useState({});
  const fileInputRef = useRef(null);
  const [brands, setBrands] = useState([]);
  const [specRows, setSpecRows] = useState([]);
  const [categoryAttributes, setCategoryAttributes] = useState([]);
  const [inventory, setInventory] = useState({ quantity: "", minStock: "", reserved: 0, note: "" });
  const [inventoryDirty, setInventoryDirty] = useState(false);

  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    price: "",
    comparePrice: "",
    sku: "",
    categoryId: "",
    brandId: "",
    type: "PHYSICAL",
    isActive: true,
    isFeatured: false,
  });

  const loadCategories = useCallback(async () => {
    try {
      const data = await getAllCategoriesAdmin();
      const list = Array.isArray(data) ? data : data?.data ?? [];
      setCategories(list);
    } catch {
      setCategories([]);
      toast({ message: "No se pudieron cargar las categorías", tone: "danger" });
    }
  }, [toast]);

  const loadBrands = useCallback(async () => {
    try {
      const data = await getBrandsAdmin();
      setBrands(Array.isArray(data) ? data : data?.data ?? []);
    } catch {
      setBrands([]);
    }
  }, []);

  const loadProduct = useCallback(async (productId) => {
    setLoading(true);
    setFormError("");
    setSlugTouched(true); // en edición no regenerar el slug automáticamente
    try {
      const product = await getProductById(productId);
      setImages(Array.isArray(product.images) ? product.images : []);
      setAltDrafts({});
      setSpecRows(specsToRows(product.specs));
      setInventory({
        quantity: product.inventory ? String(product.inventory.quantity) : "",
        minStock: product.inventory ? String(product.inventory.minStock ?? 0) : "",
        reserved: product.inventory?.reserved ?? 0,
        note: "",
      });
      setInventoryDirty(false);
      setForm({
        name: product.name || "",
        slug: product.slug || "",
        description: product.description || "",
        price: product.price ? String(product.price) : "",
        comparePrice: product.comparePrice ? String(product.comparePrice) : "",
        sku: product.sku || "",
        categoryId: product.categoryId || "",
        brandId: product.brandId || "",
        type: product.type || "PHYSICAL",
        isActive: product.isActive !== false,
        isFeatured: product.isFeatured || false,
      });
    } catch (err) {
      setFormError(err?.message || "No se pudo cargar el producto");
      toast({ message: err?.message || "No se pudo cargar el producto", tone: "danger" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadCategories();
    loadBrands();
  }, [loadCategories, loadBrands]);

  // Sugerencias de specs según la categoría elegida
  useEffect(() => {
    let ignore = false;
    if (!form.categoryId) {
      setCategoryAttributes([]);
      return;
    }
    getCategoryAttributesAdmin(form.categoryId)
      .then((data) => {
        if (ignore) return;
        const list = Array.isArray(data) ? data : data?.data ?? [];
        setCategoryAttributes(list);
      })
      .catch(() => !ignore && setCategoryAttributes([]));
    return () => {
      ignore = true;
    };
  }, [form.categoryId]);

  useEffect(() => {
    if (id) {
      setIsEdit(true);
      loadProduct(id);
    } else {
      setIsEdit(false);
      setImages([]);
      setAltDrafts({});
      setSpecRows([]);
      setCategoryAttributes([]);
      setInventory({ quantity: "", minStock: "", reserved: 0, note: "" });
      setInventoryDirty(false);
      setSlugTouched(false);
      setForm({
        name: "",
        slug: "",
        description: "",
        price: "",
        comparePrice: "",
        sku: "",
        categoryId: "",
        brandId: "",
        type: "PHYSICAL",
        isActive: true,
        isFeatured: false,
      });
    }
  }, [id, loadProduct]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
      // Slug automático desde el nombre mientras el usuario no lo edite manualmente
      ...(name === "name" && !slugTouched ? { slug: slugify(value) } : {}),
    }));
    setFormError("");
  };

  const handleSlugChange = (e) => {
    const value = e.target.value;
    setSlugTouched(true);
    setForm((prev) => ({
      ...prev,
      slug: value ? slugify(value) : "",
    }));
  };

  /* ==================== SPECS ==================== */

  const addSpecRow = (key = "", value = "") =>
    setSpecRows((rows) => [...rows, { id: crypto.randomUUID(), key, value }]);

  const updateSpecRow = (rowId, field, value) =>
    setSpecRows((rows) => rows.map((r) => (r.id === rowId ? { ...r, [field]: value } : r)));

  const removeSpecRow = (rowId) =>
    setSpecRows((rows) => rows.filter((r) => r.id !== rowId));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!form.name.trim()) {
      setFormError("El nombre es requerido");
      return;
    }
    if (!form.slug.trim()) {
      setFormError("El slug es requerido");
      return;
    }
    if (!form.sku.trim()) {
      setFormError("El SKU es requerido");
      return;
    }
    if (!form.price || Number(form.price) <= 0) {
      setFormError("El precio debe ser mayor a 0");
      return;
    }
    if (!form.categoryId) {
      setFormError("La categoría es requerida");
      return;
    }

    setLoading(true);
    try {
      const productData = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim() || null,
        price: Number(form.price),
        comparePrice: form.comparePrice ? Number(form.comparePrice) : null,
        sku: form.sku.trim().toUpperCase(),
        categoryId: form.categoryId,
        brandId: form.brandId || null,
        type: form.type,
        specs: specsFromRows(specRows),
        isActive: form.isActive,
        isFeatured: form.isFeatured,
      };

      if (isEdit && id) {
        await updateProduct(id, productData);

        // Inventario: solo si el usuario lo modificó; no tumba el guardado si falla
        if (inventoryDirty) {
          try {
            const payload = {};
            if (inventory.quantity !== "") payload.quantity = Math.max(0, Number(inventory.quantity) || 0);
            if (inventory.minStock !== "") payload.minStock = Math.max(0, Number(inventory.minStock) || 0);
            if (inventory.note.trim()) payload.note = inventory.note.trim();
            if (Object.keys(payload).length > 0) {
              await updateProductInventory(id, payload);
              setInventoryDirty(false);
              setInventory((prev) => ({ ...prev, note: "" }));
            }
          } catch (err) {
            toast({ message: err?.message || "El producto se guardó, pero el inventario no se pudo actualizar", tone: "danger" });
          }
        }

        toast({ message: "Producto actualizado exitosamente", tone: "success" });
      } else {
        const created = await createProduct(productData);
        toast({ message: "Producto creado exitosamente. Ahora puedes subir imágenes.", tone: "success" });
        if (created?.id) {
          navigate(`/admin/productos/${created.id}`, { replace: true });
        }
      }
    } catch (err) {
      setFormError(err?.message || "Error al guardar el producto");
    } finally {
      setLoading(false);
    }
  };

  const handleInventoryChange = (e) => {
    const { name, value } = e.target;
    setInventory((prev) => ({ ...prev, [name]: value }));
    setInventoryDirty(true);
  };

  const handlePickImages = () => fileInputRef.current?.click();

  const handleUploadImages = async (e) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = ""; // permite volver a elegir el mismo archivo
    if (files.length === 0) return;
    if (!id) {
      toast({ message: "Guarda el producto antes de subir imágenes", tone: "warning" });
      return;
    }
    setUploading(true);
    try {
      const res = await uploadProductImages(id, files);
      const list = res?.data ?? res ?? [];
      setImages(Array.isArray(list) ? list : []);
      toast({ message: "Imágenes subidas exitosamente", tone: "success" });
    } catch (err) {
      toast({ message: err?.message || "No se pudieron subir las imágenes", tone: "danger" });
    } finally {
      setUploading(false);
    }
  };

  const handleSetPrimary = async (imageId) => {
    try {
      await setPrimaryProductImage(id, imageId);
      setImages((prev) => prev.map((img) => ({ ...img, isPrimary: img.id === imageId })));
      toast({ message: "Imagen principal actualizada", tone: "success" });
    } catch (err) {
      toast({ message: err?.message || "No se pudo marcar la imagen principal", tone: "danger" });
    }
  };

  const handleDeleteImage = async () => {
    const imageId = imageToDelete;
    setImageToDelete(null);
    if (!imageId) return;
    try {
      await deleteProductImage(id, imageId);
      setImages((prev) => {
        const next = prev.filter((img) => img.id !== imageId);
        // Si se eliminó la principal, el backend reasigna otra; reflejarlo al recargar
        if (next.length > 0 && !next.some((img) => img.isPrimary)) {
          getProductById(id)
            .then((p) => setImages(Array.isArray(p?.images) ? p.images : []))
            .catch(() => {});
        }
        return next;
      });
      toast({ message: "Imagen eliminada", tone: "success" });
    } catch (err) {
      toast({ message: err?.message || "No se pudo eliminar la imagen", tone: "danger" });
    }
  };

  const handleAltBlur = async (image) => {
    const draft = altDrafts[image.id];
    if (draft === undefined || draft === (image.altText ?? "")) return;
    try {
      await updateProductImageAlt(id, image.id, draft);
      setImages((prev) => prev.map((img) => (img.id === image.id ? { ...img, altText: draft || null } : img)));
    } catch (err) {
      toast({ message: err?.message || "No se pudo guardar el texto alternativo", tone: "danger" });
    }
  };

  return (
    <div className="bg-light p-6 lg:p-8">
      <PageHeader
        title={isEdit ? "Editar producto" : "Nuevo producto"}
        description={
          isEdit
            ? "Modifica la información del producto"
            : "Agrega un nuevo producto al catálogo"
        }
        action="/admin/productos"
        actionLabel="Volver al listado"
      />

      {formError && (
        <div className="rounded-lg border border-danger/30 bg-danger/5 p-4 text-sm mb-6">
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-8">
        {/* Información básica */}
        <div className="rounded-2xl border border-border bg-surface p-6">
          <h3 className="text-lg font-extrabold tracking-tight text-ink mb-4 flex items-center gap-2">
            <Folder size={18} className="text-primary" /> Información del producto
          </h3>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="col-span-2">
              <label className="block text-sm font-semibold text-ink mb-2">Nombre del producto</label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Ejemplo: Laptop Gamer RTX 4090"
                className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-2">Slug (URL)</label>
              <input
                name="slug"
                value={form.slug}
                onChange={handleSlugChange}
                placeholder="ej: laptop-gamer-rtx-4090"
                className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-2">SKU</label>
              <input
                name="sku"
                value={form.sku}
                onChange={handleChange}
                placeholder="Ejemplo: RTX4090-001"
                className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-semibold text-ink mb-2">Descripción</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={3}
                placeholder="Describe las características principales del producto..."
                className="h-32 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
              />
            </div>
          </div>
        </div>

        {/* Precio e inventario */}
        <div className="rounded-2xl border border-border bg-surface p-6">
          <h3 className="text-lg font-extrabold tracking-tight text-ink mb-4 flex items-center gap-2">
            <ShoppingCart size={18} className="text-primary" /> Precio e inventario
          </h3>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-semibold text-ink mb-2">Precio</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted text-sm">$</span>
                <input
                  name="price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.price}
                  onChange={handleChange}
                  placeholder="0.00"
                  className="h-11 w-full pl-8 rounded-xl border border-border bg-surface px-4 text-ink focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-2">Precio anterior</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted text-sm">$</span>
                <input
                  name="comparePrice"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.comparePrice}
                  onChange={handleChange}
                  placeholder="0.00"
                  className="h-11 w-full pl-8 rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-2">Tipo de producto</label>
              <select
                name="type"
                value={form.type}
                onChange={handleChange}
                className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
              >
                <option value="PHYSICAL">Producto físico</option>
                <option value="WARRANTY">Garantía</option>
              </select>
            </div>

            <div className="flex items-end">
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  name="isActive"
                  type="checkbox"
                  checked={form.isActive}
                  onChange={handleChange}
                  className="h-5 w-5 rounded accent-primary"
                />
                Activo
              </label>
            </div>

            <div className="flex items-end">
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  name="isFeatured"
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={handleChange}
                  className="h-5 w-5 rounded accent-primary"
                />
                Destacado
              </label>
            </div>

            {/* Inventario (solo en edición: la API crea/ajusta vía /admin/products/:id/inventory) */}
            {isEdit && (
              <div className="col-span-full mt-2 border-t border-border pt-5">
                <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted">
                  <Boxes size={16} className="text-primary" /> Inventario
                </h4>
                <div className="mt-3 grid gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="inv-quantity" className="block text-sm font-semibold text-ink mb-2">Stock disponible</label>
                    <input
                      id="inv-quantity"
                      name="quantity"
                      type="number"
                      min="0"
                      step="1"
                      value={inventory.quantity}
                      onChange={handleInventoryChange}
                      placeholder="0"
                      className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="inv-minstock" className="block text-sm font-semibold text-ink mb-2">Stock mínimo (alerta)</label>
                    <input
                      id="inv-minstock"
                      name="minStock"
                      type="number"
                      min="0"
                      step="1"
                      value={inventory.minStock}
                      onChange={handleInventoryChange}
                      placeholder="0"
                      className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="inv-reserved" className="block text-sm font-semibold text-ink mb-2">Reservado</label>
                    <input
                      id="inv-reserved"
                      name="reserved"
                      type="number"
                      value={inventory.reserved}
                      disabled
                      readOnly
                      className="h-11 w-full cursor-not-allowed rounded-xl border border-border bg-light px-4 text-muted"
                    />
                    <p className="mt-1 text-xs text-muted">Lo gestionan los carritos en curso.</p>
                  </div>
                  <div className="sm:col-span-3">
                    <label htmlFor="inv-note" className="block text-sm font-semibold text-ink mb-2">Nota del ajuste (opcional)</label>
                    <input
                      id="inv-note"
                      name="note"
                      type="text"
                      value={inventory.note}
                      onChange={handleInventoryChange}
                      placeholder="Ej: conteo físico de tienda, devolución de proveedor..."
                      className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
                    />
                    <p className="mt-1 text-xs text-muted">Se guarda como movimiento de ajuste con la diferencia de stock.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Especificaciones */}
        <div className="rounded-2xl border border-border bg-surface p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-extrabold tracking-tight text-ink flex items-center gap-2">
              <Boxes size={18} className="text-primary" /> Especificaciones
            </h3>
            <button
              type="button"
              onClick={() => addSpecRow()}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-light px-4 py-2 text-xs font-semibold text-ink transition hover:border-primary hover:text-primary"
            >
              <Plus size={14} /> Agregar especificación
            </button>
          </div>

          {categoryAttributes.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-muted">Sugeridas por la categoría:</span>
              {categoryAttributes.slice(0, 12).map((attr) => (
                <button
                  key={attr.id}
                  type="button"
                  onClick={() => addSpecRow(attr.key)}
                  title={attr.label + (attr.unit ? ` (${attr.unit})` : "")}
                  className="rounded-full border border-primary/30 bg-primary/5 px-3 py-1 text-xs font-semibold text-primary transition hover:bg-primary/10"
                >
                  {attr.label}{attr.unit ? ` (${attr.unit})` : ""}
                </button>
              ))}
            </div>
          )}

          {specRows.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-5 text-center text-sm text-muted">
              Sin especificaciones todavía. Agrega datos como procesador, RAM, VRAM o capacidad.
            </p>
          ) : (
            <ul className="space-y-2">
              {specRows.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center gap-2">
                  <input
                    value={row.key}
                    onChange={(e) => updateSpecRow(row.id, "key", e.target.value)}
                    placeholder="clave (ej: procesador)"
                    aria-label="Clave de la especificación"
                    className="h-10 min-w-[9rem] flex-1 rounded-lg border border-border bg-surface px-3 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  <input
                    value={row.value}
                    onChange={(e) => updateSpecRow(row.id, "value", e.target.value)}
                    placeholder="valor (ej: Intel Core i7-1355U)"
                    aria-label="Valor de la especificación"
                    className="h-10 min-w-[11rem] flex-[2] rounded-lg border border-border bg-surface px-3 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  <button
                    type="button"
                    onClick={() => removeSpecRow(row.id)}
                    aria-label="Eliminar especificación"
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-danger/10 hover:text-danger"
                  >
                    <X size={18} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-muted">
            Los valores numéricos y <code className="rounded bg-light px-1">true</code>/<code className="rounded bg-light px-1">false</code> se guardan como número o booleano en el catálogo (filtrables por specs).
          </p>
        </div>

        {/* Categoría y marca */}
        <div className="rounded-2xl border border-border bg-surface p-6">
          <h3 className="text-lg font-extrabold tracking-tight text-ink mb-4 flex items-center gap-2">
            <Package size={18} className="text-primary" /> Categoría y marca
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="categoryId" className="block text-sm font-semibold text-ink mb-2">Categoría</label>
              <select
                id="categoryId"
                name="categoryId"
                value={form.categoryId}
                onChange={handleChange}
                className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
              >
                <option value="">Seleccionar categoría...</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="brandId" className="block text-sm font-semibold text-ink mb-2 flex items-center gap-1.5">
                <Factory size={14} className="text-muted" /> Marca
              </label>
              <select
                id="brandId"
                name="brandId"
                value={form.brandId}
                onChange={handleChange}
                className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
              >
                <option value="">Sin marca</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Imágenes */}
        <div className="rounded-2xl border border-border bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="text-lg font-extrabold tracking-tight text-ink flex items-center gap-2">
              <ImagePlus size={18} className="text-primary" /> Imágenes del producto
              {isEdit && images.length > 0 && (
                <span className="text-sm font-semibold text-muted">· {images.length}/8</span>
              )}
            </h3>
            {isEdit && (
              <button
                type="button"
                onClick={handlePickImages}
                disabled={uploading || images.length >= 8}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {uploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
                {uploading ? "Subiendo..." : "Subir imágenes"}
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            multiple
            hidden
            onChange={handleUploadImages}
          />

          {!isEdit ? (
            <p className="text-sm text-muted rounded-xl border border-dashed border-border p-6 text-center">
              Guarda el producto primero y luego podrás subir sus imágenes.
            </p>
          ) : images.length === 0 ? (
            <button
              type="button"
              onClick={handlePickImages}
              disabled={uploading}
              className="grid w-full place-items-center gap-2 rounded-xl border border-dashed border-border p-8 text-muted transition hover:border-primary hover:text-primary"
            >
              <ImagePlus size={32} strokeWidth={1.25} />
              <span className="text-sm font-medium">Aún no hay imágenes. Haz clic para subir la primera.</span>
              <span className="text-xs">JPG, PNG, WebP, GIF o AVIF · máx. 5 MB por archivo · máx. 8 imágenes</span>
            </button>
          ) : (
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {images.map((image) => {
                const src = resolveImageUrl(image.url);
                return (
                  <li
                    key={image.id}
                    className={`group relative overflow-hidden rounded-xl border bg-light ${
                      image.isPrimary ? "border-primary ring-2 ring-primary/40" : "border-border"
                    }`}
                  >
                    <div className="aspect-square w-full overflow-hidden">
                      {src ? (
                        <img src={src} alt={image.altText || form.name || "Imagen del producto"} className="h-full w-full object-cover" loading="lazy" />
                      ) : (
                        <div className="grid h-full place-items-center text-muted"><Package size={28} /></div>
                      )}
                    </div>

                    {image.isPrimary && (
                      <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-primary px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                        <Star size={10} fill="currentColor" /> Principal
                      </span>
                    )}

                    <div className="absolute right-2 top-2 flex gap-1">
                      {!image.isPrimary && (
                        <button
                          type="button"
                          onClick={() => handleSetPrimary(image.id)}
                          title="Marcar como principal"
                          aria-label="Marcar como principal"
                          className="rounded-lg bg-ink/60 p-1.5 text-white opacity-0 backdrop-blur transition group-hover:opacity-100 hover:bg-primary"
                        >
                          <Star size={16} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setImageToDelete(image.id)}
                        title="Eliminar imagen"
                        aria-label="Eliminar imagen"
                        className="rounded-lg bg-ink/60 p-1.5 text-white opacity-0 backdrop-blur transition group-hover:opacity-100 hover:bg-danger"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <input
                      type="text"
                      value={altDrafts[image.id] ?? image.altText ?? ""}
                      onChange={(e) => setAltDrafts((prev) => ({ ...prev, [image.id]: e.target.value }))}
                      onBlur={() => handleAltBlur(image)}
                      placeholder="Texto alternativo..."
                      aria-label="Texto alternativo de la imagen"
                      className="h-8 w-full border-t border-border bg-surface px-2 text-xs text-ink placeholder:text-muted focus:outline-none"
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Botones */}
        <div className="flex flex-wrap justify-end gap-3">
          <Link
            to="/admin/productos"
            className="rounded-lg border border-border bg-surface px-6 py-3 text-sm font-semibold text-ink transition hover:bg-light"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-primary px-8 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-70 disabled:cursor-not-allowed shadow-lg shadow-primary/30"
          >
            {loading ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938V12a6.962 6.962 0 006-6h4a6.962 6.962 0 016 6v1.938A7.962 7.962 0 0012 16.69z"></path>
                </svg>
                Guardando...
              </>
            ) : (
              <>
                {isEdit ? "Actualizar producto" : "Crear producto"} <ArrowRight size={16} className="ml-2 mt-0.5" />
              </>
            )}
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={!!imageToDelete}
        title="Eliminar imagen"
        description="Esta acción borra la imagen del servidor y no se puede deshacer."
        confirmLabel="Eliminar"
        onConfirm={handleDeleteImage}
        onCancel={() => setImageToDelete(null)}
      />
    </div>
  );
}
