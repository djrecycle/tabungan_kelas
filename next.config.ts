import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Image Docker memakai keluaran "standalone" (server minimal + dependensi yang dipakai saja).
  // Tidak aktif di luar Docker supaya `npm start` biasa tetap berjalan normal.
  output: process.env.DOCKER_BUILD === "1" ? "standalone" : undefined,
  serverExternalPackages: ["pg", "exceljs"],
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
