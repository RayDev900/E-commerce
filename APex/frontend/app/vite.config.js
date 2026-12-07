import path from "path";
import { fileURLToPath } from "url";
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // El proxy de desarrollo apunta al mismo backend que VITE_API_URL.
  const env = loadEnv(mode, __dirname, "");
  const apiTarget = (env.VITE_API_URL || "http://localhost:3000").replace(/\/api\/?$/, "");

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    build: {
      // Evitar que se generen source maps en producción (Vercel)
      sourcemap: false,
    },
    server: {
      proxy: {
        "/api": {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
    test: {
      environment: "node",
      include: ["src/**/*.test.js"],
    },
  };
});
