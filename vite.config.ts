import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Este projeto é publicado na Vercel. O wrapper da Lovable usa Cloudflare por padrão,
// então fixamos o preset do Nitro para "vercel".
export default defineConfig({
  tanstackStart: {
    // Redireciona o entry do TanStack Start para src/server.ts (wrapper de erros de SSR).
    server: { entry: "server" },
  },
  nitro: { preset: "vercel" },
});
