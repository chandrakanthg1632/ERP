import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static website: `npm run build` writes plain HTML/JS/CSS to the `out` folder, which any web host can serve.
  // All data is kept in each visitor's browser (localStorage); there is no server or database.
  output: "export",
  trailingSlash: true, // /sales-orders/ → sales-orders/index.html, which plain static hosts understand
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
