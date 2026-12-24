import type { NextConfig } from "next";
const dev = process.env.NODE_ENV !== "production";
const csp = ["default-src 'self'", `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self'", `connect-src 'self'${dev ? " ws:" : ""}`, "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self' https://checkout.stripe.com"].join("; ");
export default {
  devIndicators: false,
  poweredByHeader: false,
  serverExternalPackages: ["sharp", "@libsql/client", "paper"],
  outputFileTracingIncludes: { "/api/**": ["./public/fonts/*.woff", "./public/kit/icons.json"], "/v/**": ["./public/fonts/*.woff", "./public/kit/icons.json"], "/logo-para/**": ["./public/fonts/*.woff", "./public/kit/icons.json"], "/opengraph-image": ["./public/fonts/*.woff", "./public/kit/icons.json"] },
  async headers() {
    return [
      { source: "/:path*", headers: [{ key: "Content-Security-Policy", value: csp }, { key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }] },
      { source: "/(fonts|kit)/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
    ];
  },
} satisfies NextConfig;
