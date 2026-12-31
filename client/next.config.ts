import type { NextConfig } from "next";
import { z } from "zod";

const apiOrigin = z
  .url({ protocol: /^https?$/ })
  .refine((value) => new URL(value).origin === value, "Use an API origin without a path or credentials")
  .parse(process.env.API_ORIGIN ?? "http://127.0.0.1:4000");

const config: NextConfig = {
  devIndicators: false,
  // Keep project instructions at the workspace root.
  agentRules: false,
  experimental: { agentUpgrade: false },
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: `${apiOrigin}/api/v1/:path*` }];
  },
};

export default config;
