import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Статический экспорт (как в «Семейном бюджете» и «Семейных планах»): сайт можно
  // выложить на обычный хостинг, а данные и авторизация живут в API на Timeweb Cloud.
  output: "export",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
