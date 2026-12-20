import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite（手元のPostgres）と postgres ドライバはサーバー側でバンドルしない
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  // 初回セットアップで SQL ファイルを読むので、デプロイに含める
  outputFileTracingIncludes: { "/api/setup": ["./supabase/**/*.sql"] },
};

export default nextConfig;
