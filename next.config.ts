import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite（手元のPostgres）は wasm を読むので、サーバー側でバンドルしない
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
