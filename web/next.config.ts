import type { NextConfig } from "next";

// Halaman SIMRS dirender di browser (data dari Supabase/mode demo), jadi
// cacheComponents & partialPrefetching dimatikan agar tidak muncul peringatan
// "instant navigation" di mode pengembangan.
const nextConfig: NextConfig = {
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
