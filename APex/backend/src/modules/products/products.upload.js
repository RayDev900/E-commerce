import crypto from "crypto";
import fs from "fs";
import path from "path";
import multer from "multer";

const UPLOAD_DIR = path.resolve(process.cwd(), "uploads", "products");

// Garantiza que exista la carpeta de destino (p. ej. tras un clone fresco)
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "image/avif": ".avif",
};

const ALLOWED_EXT = { ".jpg": true, ".jpeg": true, ".png": true, ".webp": true, ".gif": true, ".avif": true };

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
        const ext = ALLOWED_MIME[file.mimetype]
            || (ALLOWED_EXT[path.extname(file.originalname).toLowerCase()] ? path.extname(file.originalname).toLowerCase() : null)
            || ".bin";
        cb(null, `${crypto.randomUUID()}${ext}`);
    },
});

// MIME declarado debe ser de imagen (o octet-stream: algunos clientes no informan tipo);
// la verificación definitiva se hace por magic bytes tras la subida (ver verifyImageSignature).
const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_MIME[file.mimetype]) return cb(null, true);
    if (file.mimetype === "application/octet-stream" && ALLOWED_EXT[ext]) return cb(null, true);
    const error = new Error("Tipo de archivo no permitido. Usa JPG, PNG, WebP, GIF o AVIF.");
    error.statusCode = 400;
    return cb(error);
};

export const uploadProductImages = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5 MB por imagen
        files: 8,
    },
}).array("images", 8);

/** Borra un archivo /uploads/... del disco de forma segura (sin salir de uploads/) */
export async function removeUploadedFile(urlPath) {
    try {
        if (!urlPath || !urlPath.startsWith("/uploads/products/")) return;
        const base = path.resolve(process.cwd(), "uploads", "products");
        const target = path.resolve(base, path.basename(urlPath));
        if (!target.startsWith(base)) return; // defensa contra path traversal
        await fs.promises.unlink(target);
    } catch (error) {
        // Archivo ya inexistente: no bloquea el borrado del registro
        if (error.code !== "ENOENT") console.error("No se pudo borrar el archivo:", error);
    }
}

/**
 * Verifica la firma mágica del archivo en disco.
 * Devuelve el tipo detectado ("png" | "jpeg" | "gif" | "webp" | "avif") o null si no es una imagen válida.
 */
export async function verifyImageSignature(filePath) {
    let handle;
    try {
        handle = await fs.promises.open(filePath, "r");
        const head = Buffer.alloc(16);
        const { bytesRead } = await handle.read(head, 0, 16, 0);
        if (bytesRead < 12) return null;

        const hex = head.subarray(0, bytesRead).toString("hex");
        const ascii = (from, to) => head.subarray(from, to).toString("ascii");

        if (hex.startsWith("89504e470d0a1a0a")) return "png";
        if (hex.startsWith("ffd8ff")) return "jpeg";
        if (head.subarray(0, 6).toString("ascii") === "GIF87a" || head.subarray(0, 6).toString("ascii") === "GIF89a") return "gif";
        if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
        // AVIF/AVIS: ISO-BMFF — "ftyp" en bytes 4-7 y marca "avif"/"avis" en 8-11
        if (ascii(4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(8, 12))) return "avif";

        return null;
    } catch {
        return null;
    } finally {
        await handle?.close();
    }
}
