import productService from './products.service.js';

// Únicamente estos campos pueden llegar desde el cliente
function pickProductData(body = {}) {
    const data = {};
    if (body.name !== undefined) data.name = String(body.name).trim();
    if (body.slug !== undefined) data.slug = String(body.slug).trim();
    if (body.description !== undefined) data.description = body.description ? String(body.description) : null;
    if (body.price !== undefined) data.price = Number(body.price);
    if (body.comparePrice !== undefined) data.comparePrice = body.comparePrice === null || body.comparePrice === '' ? null : Number(body.comparePrice);
    if (body.sku !== undefined) data.sku = String(body.sku).trim().toUpperCase();
    if (body.categoryId !== undefined) data.categoryId = body.categoryId;
    if (body.brandId !== undefined) data.brandId = body.brandId || null;
    if (body.type !== undefined) data.type = body.type;
    if (body.specs !== undefined) data.specs = body.specs && typeof body.specs === 'object' ? body.specs : {};
    if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
    if (body.isFeatured !== undefined) data.isFeatured = Boolean(body.isFeatured);
    return data;
}

function handleError(res, error, context) {
    console.error(context, error);
    if (error?.code === 'P2002') {
        const target = error?.meta?.target?.join(', ') || 'campo único';
        return res.status(409).json({ message: `Ya existe un producto con el mismo valor en: ${target}` });
    }
    if (error?.code === 'P2025') {
        return res.status(404).json({ message: 'Producto no encontrado' });
    }
    if (error?.code === 'P2003' || error?.code === 'P2014') {
        return res.status(409).json({ message: 'No se puede eliminar el producto porque tiene órdenes asociadas. Desactívalo en su lugar.' });
    }
    if (error?.code === 'P2000' || error?.name === 'PrismaClientValidationError') {
        return res.status(400).json({ message: 'Datos del producto inválidos', error: error.message });
    }
    return res.status(error.statusCode || 500).json({ message: context, error: error.message });
}

export const getAllProducts = async (req, res) => {
    try {
        const products = await productService.getAllProducts();
        res.status(200).json(products);
    } catch (error) {
        handleError(res, error, 'Error al obtener productos');
    }
}

export const getFeaturedProducts = async (req, res) => {
    try {
        const products = await productService.getFeaturedProducts();
        res.status(200).json(products);
    } catch (error) {
        handleError(res, error, 'Error al obtener productos destacados');
    }
}

export const getProductByCategory = async (req, res) => {
    try {
        const { category } = req.params;
        const products = await productService.getProductByCategory(category);
        res.status(200).json(products);
    } catch (error) {
        handleError(res, error, 'Error al obtener productos por categoría');
    }
}


export const getProductBySlug = async (req, res) => {
    try {
        const { slug } = req.params;
        const product = await productService.getProductBySlug(slug);
        if (!product) {
            return res.status(404).json({ message: 'Producto no encontrado' });
        }
        res.status(200).json(product);
    } catch (error) {
        handleError(res, error, 'Error al obtener el producto');
    }
}

export const getProductsBySpecs = async (req, res) => {
    try {
        const specs = req.query;
        const products = await productService.getProductsBySpecs(specs);
        res.status(200).json(products);
    } catch (error) {
        handleError(res, error, 'Error al buscar por especificaciones');
    }
}

export const getProductById = async (req, res) => {
    try {
        const { productId } = req.params;
        const product = await productService.getProductById(productId);
        if (!product) {
            return res.status(404).json({ message: "Producto no encontrado" });
        }
        res.status(200).json(product);
    } catch (error) {
        handleError(res, error, 'Error al obtener el producto');
    }
}

export const createProduct = async (req, res) => {
    try {
        const productData = pickProductData(req.body);
        const product = await productService.createProduct(productData);
        res.status(201).json(product);
    } catch (error) {
        handleError(res, error, 'Error al crear el producto');
    }
}

export const updateProduct = async (req, res) => {
    try {
        const { productId } = req.params;
        const productData = pickProductData(req.body);
        res.status(200).json(await productService.updateProduct(productId, productData));
    } catch (error) {
        handleError(res, error, 'Error al actualizar el producto');
    }
}

export const deleteProduct = async (req, res) => {
    try {
        const { productId } = req.params;
        res.status(200).json(await productService.deleteProduct(productId));
    } catch (error) {
        handleError(res, error, 'Error al eliminar el producto');
    }
}
