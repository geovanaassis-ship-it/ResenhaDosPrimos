import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Os dados mudam pela área administrativa, por isso as páginas são renderizadas a cada acesso.
  poweredByHeader: false,
  experimental: {
    // Fotos são reduzidas no navegador e enviadas uma por vez (máx. 4 MB).
    serverActions: { bodySizeLimit: "5mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
