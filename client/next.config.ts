import type { NextConfig } from "next";

const config: NextConfig = {
  devIndicators: false,
  // Keep project instructions at the workspace root.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
